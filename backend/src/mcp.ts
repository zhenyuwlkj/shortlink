/**
 * Remote MCP server (Streamable HTTP, stateless) so AI agents can manage short
 * links. One endpoint — POST /mcp — speaking JSON-RPC per the MCP spec, with
 * the existing API keys as auth (`Authorization: Bearer sk_…`).
 *
 * Built for agent ergonomics:
 * - every tool that targets a link accepts an id, a slug, OR a full short URL;
 * - expiry can be relative ("30m", "12h", "7d") instead of an ISO timestamp;
 * - tags can be added/removed incrementally, not just replaced;
 * - results carry structuredContent (spec 2025-06-18) plus a text fallback;
 * - read-only/destructive annotations let clients auto-approve safe tools.
 *
 * Every call is dispatched back through the Worker's own /api/v1 routes, so
 * MCP inherits the public API's validation, per-key rate limits and the admin
 * kill-switches with zero duplicated logic.
 */
import type { AppContext } from "./env";
import { getDbHandle } from "./db";
import { getCachedPublicConfig } from "./lib/appconfig";
import { resolveApiKey } from "./lib/apikeys";
import type { LinkDTO } from "@shared/types";

const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_VERSION = "1.1.0";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Dispatch = (req: Request) => Promise<Response>;

interface ToolCtx {
  dispatch: Dispatch;
  origin: string;
  auth: string;
  /** Host short links live on when no custom domain is chosen. */
  defaultHost: string;
}

// --- Tool catalogue -----------------------------------------------------------

const RANGE_ENUM = ["24h", "7d", "30d", "90d", "all"];

const LINK_REF = {
  type: "string",
  description:
    '短链——可传其 id、后缀 slug（例如 "promo"），或完整短链 URL（例如 "https://go.brand.com/promo"）',
};

const EXPIRES_IN = {
  type: "string",
  description:
    '相对过期时间，例如 "30m"、"12h"、"7d"、"4w"（分钟/小时/天/周），可替代 expiresAt。',
};

const GEO_RULES = {
  type: "array",
  description:
    "按国家/地区跳转的覆盖规则；country 为 ISO-3166 alpha-2 代码（例如 TH、US）。访客所在国家/地区命中时，优先于按操作系统分流的目标和默认目标地址。传入后将替换整组规则，最多 20 条。",
  items: {
    type: "object",
    properties: {
      country: { type: "string", description: "ISO-3166 alpha-2 代码" },
      url: { type: "string", description: "该国家/地区的目标地址" },
    },
    required: ["country", "url"],
  },
};

interface ToolDef {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    title: string;
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
}

const annotate = (
  title: string,
  opts: { readOnly?: boolean; destructive?: boolean; idempotent?: boolean } = {},
) => ({
  title,
  readOnlyHint: opts.readOnly ?? false,
  destructiveHint: opts.destructive ?? false,
  idempotentHint: opts.idempotent ?? false,
  openWorldHint: false,
});

const TOOLS: ToolDef[] = [
  {
    name: "get_overview",
    title: "账户概览",
    description:
      "账户概览：项目（含短链数量）、可用的自定义域名和最近的短链。建议先调用它了解情况。",
    inputSchema: { type: "object", properties: {} },
    annotations: annotate("账户概览", { readOnly: true, idempotent: true }),
  },
  {
    name: "create_link",
    title: "创建短链",
    description:
      "创建一条短链，返回短链及其最终 shortUrl 和可直接使用的二维码 URL。" +
      "不传 `slug` 则随机生成后缀。`domain` 必须是账户中已验证的自定义域名（见 list_domains），不传则使用默认域名。",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", description: "要缩短的 http(s) URL" },
        slug: { type: "string", description: "自定义后缀（3–32 个字符：字母、数字、- 或 _）" },
        domain: { type: "string", description: "承载该后缀的自定义域名" },
        tags: { type: "array", items: { type: "string" }, description: "用于分类的标签（最多 20 个）" },
        password: { type: "string", description: "为短链设置访问密码" },
        expiresAt: { type: "string", description: "ISO 8601 格式的过期时间" },
        expiresIn: EXPIRES_IN,
        iosUrl: { type: "string", description: "iOS 访客改跳到此地址" },
        androidUrl: { type: "string", description: "Android 访客改跳到此地址" },
        desktopUrl: { type: "string", description: "桌面端访客改跳到此地址" },
        geoRules: GEO_RULES,
        projectId: { type: "string", description: "短链所属项目（见 list_projects）" },
      },
      required: ["destination"],
    },
    annotations: annotate("创建短链"),
  },
  {
    name: "list_links",
    title: "短链列表",
    description:
      "列出账户的短链，按创建时间从新到旧（每页 20 条）。`q` 搜索后缀、目标地址和标签；`tag` 按标签精确筛选；传入上次结果的 `cursor` 可翻到下一页。",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string", description: "搜索文本（匹配后缀、目标地址和标签）" },
        tag: { type: "string", description: "只列出带此标签的短链" },
        projectId: { type: "string", description: "只列出该项目下的短链" },
        cursor: { type: "string", description: "上一页返回的 nextCursor" },
      },
    },
    annotations: annotate("短链列表", { readOnly: true, idempotent: true }),
  },
  {
    name: "get_link",
    title: "查看短链",
    description: "获取一条短链的全部设置和二维码 URL。",
    inputSchema: {
      type: "object",
      properties: { link: LINK_REF },
      required: ["link"],
    },
    annotations: annotate("查看短链", { readOnly: true, idempotent: true }),
  },
  {
    name: "update_link",
    title: "更新短链",
    description:
      "更新短链，只修改传入的字段。更改 `slug`/`domain` 后，旧短链 URL 仍会跳转（转为别名）。" +
      "`tags` 会替换整组标签；`addTags`/`removeTags` 用于增删。将 `password` 设为 null 可取消密码保护，`expiresAt` 设为 null 表示永不过期，`isActive` 设为 false 表示暂停。",
    inputSchema: {
      type: "object",
      properties: {
        link: LINK_REF,
        destination: { type: "string", description: "新的目标地址" },
        slug: { type: "string", description: "新的短链后缀" },
        domain: { type: ["string", "null"], description: "自定义域名，设为 null 使用默认域名" },
        tags: { type: "array", items: { type: "string" }, description: "替换全部标签" },
        addTags: { type: "array", items: { type: "string" }, description: "添加这些标签" },
        removeTags: { type: "array", items: { type: "string" }, description: "移除这些标签" },
        isActive: { type: "boolean", description: "是否启用（false 为暂停）" },
        password: { type: ["string", "null"], description: "短链访问密码，设为 null 取消保护" },
        expiresAt: { type: ["string", "null"], description: "ISO 8601 格式的过期时间，设为 null 清除" },
        expiresIn: EXPIRES_IN,
        iosUrl: { type: ["string", "null"], description: "iOS 访客改跳地址，设为 null 清除" },
        androidUrl: { type: ["string", "null"], description: "Android 访客改跳地址，设为 null 清除" },
        desktopUrl: { type: ["string", "null"], description: "桌面端访客改跳地址，设为 null 清除" },
        geoRules: GEO_RULES,
        projectId: { type: "string", description: "短链所属项目" },
      },
      required: ["link"],
    },
    annotations: annotate("更新短链", { idempotent: true }),
  },
  {
    name: "delete_link",
    title: "删除短链",
    description: "永久删除短链及其统计数据，此操作不可撤销——如只想暂停，请优先用 update_link 将 isActive 设为 false。",
    inputSchema: {
      type: "object",
      properties: { link: LINK_REF },
      required: ["link"],
    },
    annotations: annotate("删除短链", { destructive: true, idempotent: true }),
  },
  {
    name: "get_link_stats",
    title: "短链统计",
    description:
      "短链统计：总量、独立访客、每日趋势，以及热门国家/地区、来源、设备、浏览器和操作系统。机器人流量已被过滤。",
    inputSchema: {
      type: "object",
      properties: {
        link: LINK_REF,
        range: { type: "string", enum: RANGE_ENUM, description: "时间范围（默认 7d）" },
      },
      required: ["link"],
    },
    annotations: annotate("短链统计", { readOnly: true, idempotent: true }),
  },
  {
    name: "get_link_activity",
    title: "最近点击",
    description: "短链最近 20 次真人点击（时间、国家/地区、浏览器、操作系统、设备、来源）。",
    inputSchema: {
      type: "object",
      properties: { link: LINK_REF },
      required: ["link"],
    },
    annotations: annotate("最近点击", { readOnly: true, idempotent: true }),
  },
  {
    name: "list_domains",
    title: "域名列表",
    description:
      "账户的自定义域名及其状态。只有 `usable: true` 的域名才能承载短链后缀。",
    inputSchema: { type: "object", properties: {} },
    annotations: annotate("域名列表", { readOnly: true, idempotent: true }),
  },
  {
    name: "list_projects",
    title: "项目列表",
    description: "账户的项目（短链文件夹），含各项目短链数量和默认项目。",
    inputSchema: { type: "object", properties: {} },
    annotations: annotate("项目列表", { readOnly: true, idempotent: true }),
  },
  {
    name: "bulk_import",
    title: "批量导入",
    description:
      "一次最多创建 500 条短链。每行独立处理，失败的行会逐行报告，其余照常创建。",
    inputSchema: {
      type: "object",
      properties: {
        rows: {
          type: "array",
          maxItems: 500,
          items: {
            type: "object",
            properties: {
              destination: { type: "string", description: "要缩短的 http(s) URL" },
              slug: { type: "string", description: "自定义后缀（可选）" },
              domain: { type: "string", description: "自定义域名（可选）" },
              tags: { type: "array", items: { type: "string" }, description: "用于分类的标签" },
            },
            required: ["destination"],
          },
        },
      },
      required: ["rows"],
    },
    annotations: annotate("批量导入"),
  },
  {
    name: "get_qr",
    title: "二维码",
    description:
      "短链的二维码 URL：可分享的二维码页面和 SVG 图片直链（均按短链已保存的二维码设计生成）。",
    inputSchema: {
      type: "object",
      properties: { link: LINK_REF },
      required: ["link"],
    },
    annotations: annotate("二维码", { readOnly: true, idempotent: true }),
  },
];

// --- API dispatch helpers ------------------------------------------------------

async function callApi(
  ctx: ToolCtx,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const res = await ctx.dispatch(
    new Request(`${ctx.origin}${path}`, {
      method,
      headers: {
        authorization: ctx.auth,
        accept: "application/json",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  );
  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(
      typeof json.error === "string" ? json.error : `请求失败（HTTP ${res.status}）`,
    );
  }
  return json;
}

/** Trim a LinkDTO down to what an agent needs, with QR URLs included. */
function compactLink(l: LinkDTO): Record<string, unknown> {
  let qrOrigin = "";
  try {
    qrOrigin = new URL(l.shortUrl).origin;
  } catch {
    /* leave QR fields off if the URL is somehow malformed */
  }
  return {
    id: l.id,
    shortUrl: l.shortUrl,
    destination: l.destination,
    slug: l.slug,
    domain: l.domain,
    tags: l.tags,
    isActive: l.isActive,
    clickCount: l.clickCount,
    hasPassword: l.hasPassword,
    expiresAt: l.expiresAt,
    iosUrl: l.iosUrl,
    androidUrl: l.androidUrl,
    desktopUrl: l.desktopUrl,
    geoRules: l.geoRules,
    projectId: l.projectId,
    createdAt: l.createdAt,
    ...(qrOrigin
      ? {
          qrPage: `${qrOrigin}/qr/${l.slug}`,
          qrImageSvg: `${qrOrigin}/qr/${l.slug}.svg`,
        }
      : {}),
  };
}

/** Map a custom-domain hostname to its id (or null/undefined passthrough). */
async function resolveDomainArg(
  ctx: ToolCtx,
  domain: unknown,
): Promise<string | null | undefined> {
  if (domain === undefined) return undefined;
  if (domain === null || domain === "") return null;
  const data = await callApi(ctx, "GET", "/api/v1/domains");
  const domains = (data.domains ?? []) as { id: string; hostname: string; status: string }[];
  const wanted = String(domain).toLowerCase();
  if (wanted === ctx.defaultHost.toLowerCase()) return null; // default host, not a custom domain
  const hit = domains.find(
    (d) => d.hostname === wanted && (d.status === "verified" || d.status === "active"),
  );
  if (!hit) {
    const usable = domains
      .filter((d) => d.status === "verified" || d.status === "active")
      .map((d) => d.hostname);
    throw new Error(
      `域名 "${domain}" 不是本账户已验证的域名。可用域名：${
        usable.length ? usable.join(", ") : "（无——请先在控制台添加）"
      }`,
    );
  }
  return hit.id;
}

/**
 * Resolve a link reference — id, slug, or full short URL — to its id.
 * Friendly errors: unknown refs say so; an ambiguous slug lists the candidates.
 */
async function resolveLinkRef(ctx: ToolCtx, ref: unknown): Promise<string> {
  const raw = String(ref ?? "").trim();
  if (!raw) throw new Error("请提供 `link`：id、后缀 slug 或完整短链 URL");
  if (UUID_RE.test(raw)) return raw;

  let slug = raw;
  let host: string | undefined;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || raw.includes("/")) {
    try {
      const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
      slug = u.pathname.replace(/^\/+|\/+$/g, "");
      host = u.host.toLowerCase();
    } catch {
      throw new Error(`"${raw}" 不是有效的短链引用`);
    }
    if (!slug || slug.includes("/")) {
      throw new Error(`"${raw}" 不像是短链（应为 <域名>/<后缀>）`);
    }
  }

  const params = new URLSearchParams({ slug });
  if (host) {
    params.set("host", host === ctx.defaultHost.toLowerCase() ? "default" : host);
  }
  const data = await callApi(ctx, "GET", `/api/v1/links?${params}`);
  const matches = (data.links ?? []) as LinkDTO[];
  if (matches.length === 1) return matches[0].id;
  if (matches.length === 0) {
    throw new Error(`未找到 "${raw}" 对应的短链——可用 list_links 浏览`);
  }
  throw new Error(
    `"${slug}" 在多个域名下都存在——请明确指定：${matches
      .map((m) => m.shortUrl)
      .join(", ")}`,
  );
}

/** Match the web editor's affordance: a bare domain gets https:// added. */
function normalizeDestination(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const v = value.trim();
  if (v && !/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) return `https://${v}`;
  return v;
}

/** Turn "30m" / "12h" / "7d" / "4w" into an ISO timestamp from now. */
function parseExpiresIn(value: unknown): string {
  const m = /^(\d{1,4})\s*([mhdw])$/i.exec(String(value ?? "").trim());
  if (!m) {
    throw new Error(
      `expiresIn "${value}" 无效——请使用例如 "30m"、"12h"、"7d" 或 "4w"`,
    );
  }
  const n = Number(m[1]);
  const unitMs = { m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 }[
    m[2].toLowerCase() as "m" | "h" | "d" | "w"
  ];
  return new Date(Date.now() + n * unitMs).toISOString();
}

// --- Tool execution -------------------------------------------------------------

async function executeTool(
  ctx: ToolCtx,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case "get_overview": {
      const [projects, domains, links] = await Promise.all([
        callApi(ctx, "GET", "/api/v1/projects"),
        callApi(ctx, "GET", "/api/v1/domains"),
        callApi(ctx, "GET", "/api/v1/links"),
      ]);
      const projectList = (projects.projects ?? []) as {
        id: string;
        name: string;
        linkCount: number;
        isDefault: boolean;
      }[];
      const domainList = (domains.domains ?? []) as {
        hostname: string;
        status: string;
      }[];
      const recent = ((links.links ?? []) as LinkDTO[]).slice(0, 5);
      return {
        totalLinks: projectList.reduce((n, p) => n + p.linkCount, 0),
        defaultHost: ctx.defaultHost,
        projects: projectList.map((p) => ({
          id: p.id,
          name: p.name,
          linkCount: p.linkCount,
          isDefault: p.isDefault,
        })),
        domains: domainList.map((d) => ({
          hostname: d.hostname,
          status: d.status,
          usable: d.status === "verified" || d.status === "active",
        })),
        recentLinks: recent.map(compactLink),
      };
    }
    case "create_link": {
      const domainId = await resolveDomainArg(ctx, args.domain);
      const body: Record<string, unknown> = {
        destination: normalizeDestination(args.destination),
      };
      for (const k of [
        "slug",
        "tags",
        "password",
        "expiresAt",
        "iosUrl",
        "androidUrl",
        "desktopUrl",
        "geoRules",
        "projectId",
      ]) {
        if (args[k] !== undefined) body[k] = args[k];
      }
      if (args.expiresIn !== undefined) body.expiresAt = parseExpiresIn(args.expiresIn);
      if (domainId !== undefined) body.domainId = domainId;
      const r = await callApi(ctx, "POST", "/api/v1/links", body);
      return compactLink(r.link as LinkDTO);
    }
    case "list_links": {
      const params = new URLSearchParams();
      for (const k of ["q", "tag", "projectId", "cursor"] as const) {
        if (typeof args[k] === "string" && args[k]) params.set(k, args[k] as string);
      }
      const qs = params.size ? `?${params}` : "";
      const r = await callApi(ctx, "GET", `/api/v1/links${qs}`);
      return {
        links: ((r.links ?? []) as LinkDTO[]).map(compactLink),
        nextCursor: r.nextCursor ?? null,
      };
    }
    case "get_link": {
      const id = await resolveLinkRef(ctx, args.link);
      const r = await callApi(ctx, "GET", `/api/v1/links/${id}`);
      return compactLink(r.link as LinkDTO);
    }
    case "update_link": {
      const id = await resolveLinkRef(ctx, args.link);
      const domainId = await resolveDomainArg(ctx, args.domain);
      const body: Record<string, unknown> = {};
      for (const k of [
        "destination",
        "slug",
        "tags",
        "isActive",
        "password",
        "expiresAt",
        "iosUrl",
        "androidUrl",
        "desktopUrl",
        "geoRules",
        "projectId",
      ]) {
        if (args[k] !== undefined) body[k] = args[k];
      }
      if (body.destination !== undefined) {
        body.destination = normalizeDestination(body.destination);
      }
      if (args.expiresIn !== undefined) body.expiresAt = parseExpiresIn(args.expiresIn);
      if (domainId !== undefined) body.domainId = domainId;
      // Incremental tag edits: fetch the current set, then adjust.
      const addTags = Array.isArray(args.addTags) ? (args.addTags as string[]) : [];
      const removeTags = Array.isArray(args.removeTags)
        ? (args.removeTags as string[])
        : [];
      if (addTags.length || removeTags.length) {
        const baseTags = Array.isArray(body.tags)
          ? (body.tags as string[])
          : (((await callApi(ctx, "GET", `/api/v1/links/${id}`)).link as LinkDTO)
              .tags ?? []);
        const next = new Set(baseTags);
        for (const t of addTags) next.add(t);
        for (const t of removeTags) next.delete(t);
        body.tags = [...next];
      }
      if (Object.keys(body).length === 0) throw new Error("没有要更新的字段");
      const r = await callApi(ctx, "PATCH", `/api/v1/links/${id}`, body);
      return compactLink(r.link as LinkDTO);
    }
    case "delete_link": {
      const id = await resolveLinkRef(ctx, args.link);
      await callApi(ctx, "DELETE", `/api/v1/links/${id}`);
      return { ok: true, deleted: id };
    }
    case "get_link_stats": {
      const id = await resolveLinkRef(ctx, args.link);
      const range = RANGE_ENUM.includes(String(args.range)) ? args.range : "7d";
      return callApi(ctx, "GET", `/api/v1/links/${id}/stats?range=${range}`);
    }
    case "get_link_activity": {
      const id = await resolveLinkRef(ctx, args.link);
      return callApi(ctx, "GET", `/api/v1/links/${id}/activity`);
    }
    case "list_domains": {
      const r = await callApi(ctx, "GET", "/api/v1/domains");
      const domains = (r.domains ?? []) as {
        id: string;
        hostname: string;
        status: string;
      }[];
      return {
        defaultHost: ctx.defaultHost,
        domains: domains.map((d) => ({
          id: d.id,
          hostname: d.hostname,
          status: d.status,
          usable: d.status === "verified" || d.status === "active",
        })),
      };
    }
    case "list_projects":
      return callApi(ctx, "GET", "/api/v1/projects");
    case "bulk_import": {
      const rows = (Array.isArray(args.rows) ? args.rows : []) as Record<
        string,
        unknown
      >[];
      // Resolve each distinct hostname once, then swap it in per row.
      const hostnames = [
        ...new Set(
          rows
            .map((r) => r.domain)
            .filter((d): d is string => typeof d === "string" && d !== ""),
        ),
      ];
      const ids = new Map<string, string | null | undefined>();
      for (const h of hostnames) ids.set(h, await resolveDomainArg(ctx, h));
      const mapped = rows.map((r) => {
        const { domain, ...rest } = r;
        rest.destination = normalizeDestination(rest.destination);
        const domainId = typeof domain === "string" && domain ? ids.get(domain) : undefined;
        return domainId !== undefined && domainId !== null
          ? { ...rest, domainId }
          : rest;
      });
      const r = await callApi(ctx, "POST", "/api/v1/links/import", { rows: mapped });
      return {
        created: ((r.created ?? []) as LinkDTO[]).map(compactLink),
        errors: r.errors ?? [],
      };
    }
    case "get_qr": {
      const id = await resolveLinkRef(ctx, args.link);
      const r = await callApi(ctx, "GET", `/api/v1/links/${id}`);
      const link = r.link as LinkDTO;
      const origin = new URL(link.shortUrl).origin;
      return {
        qrPage: `${origin}/qr/${link.slug}`,
        qrImageSvg: `${origin}/qr/${link.slug}.svg`,
        shortUrl: link.shortUrl,
      };
    }
    default:
      throw new Error(`未知工具：${name}`);
  }
}

// --- JSON-RPC plumbing -----------------------------------------------------------

interface RpcRequest {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: Record<string, unknown>;
}

const rpcError = (id: RpcRequest["id"], code: number, message: string) => ({
  jsonrpc: "2.0" as const,
  id: id ?? null,
  error: { code, message },
});

const rpcResult = (id: RpcRequest["id"], result: unknown) => ({
  jsonrpc: "2.0" as const,
  id: id ?? null,
  result,
});

/** Handle one MCP HTTP request (stateless Streamable HTTP transport). */
export async function handleMcp(c: AppContext, dispatch: Dispatch): Promise<Response> {
  // DNS-rebinding defense: agents don't send Origin; browsers do — reject cross.
  const reqOrigin = c.req.header("origin");
  if (reqOrigin && reqOrigin !== new URL(c.req.url).origin) {
    return c.json({ error: "已拦截跨站请求" }, 403);
  }
  if (c.req.method !== "POST") {
    return c.body(null, 405, { Allow: "POST" });
  }

  // Admin kill-switches: the public API master switch and the MCP toggle.
  const cfg = await getCachedPublicConfig(c.env);
  if (!cfg.apiEnabled || !cfg.mcpEnabled) {
    return c.json({ error: "MCP 服务目前已停用" }, 403);
  }

  // Authenticate the API key up front so a bad key fails at connect time, not
  // on the first tool call. (KV-cached, so this is cheap per request.)
  const auth = c.req.header("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) {
    return c.json({ error: "请提供 API 密钥：Authorization: Bearer sk_…" }, 401, {
      "WWW-Authenticate": "Bearer",
    });
  }
  {
    const { db, schema, close } = getDbHandle(c.env);
    try {
      const ok = await resolveApiKey(c.env, db, schema, auth.slice(7).trim());
      if (!ok) {
        return c.json({ error: "API 密钥无效或已被撤销" }, 401, {
          "WWW-Authenticate": "Bearer",
        });
      }
    } finally {
      c.executionCtx.waitUntil(close());
    }
  }

  let rpc: RpcRequest;
  try {
    rpc = (await c.req.json()) as RpcRequest;
  } catch {
    return c.json(rpcError(null, -32700, "请求解析失败"));
  }
  if (Array.isArray(rpc)) {
    return c.json(rpcError(null, -32600, "不支持批量请求"));
  }

  // Notifications get acknowledged with 202 and no body.
  if (rpc.id === undefined && rpc.method?.startsWith("notifications/")) {
    return c.body(null, 202);
  }

  let defaultHost = "";
  try {
    defaultHost = new URL(cfg.appOrigin).host;
  } catch {
    defaultHost = "";
  }
  const ctx: ToolCtx = {
    dispatch,
    origin: new URL(c.req.url).origin,
    auth,
    defaultHost,
  };

  switch (rpc.method) {
    case "initialize": {
      const requested = String(rpc.params?.protocolVersion ?? "");
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
        ? requested
        : SUPPORTED_PROTOCOLS[0];
      return c.json(
        rpcResult(rpc.id, {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: cfg.appName, version: SERVER_VERSION },
          instructions:
            `${cfg.appOrigin} 的短链管理工具。` +
            "建议先调用 get_overview 查看项目、域名和最近的短链。" +
            "带 `link` 参数的工具可传 id、后缀 slug 或完整短链 URL。" +
            '过期时间可通过 expiresIn 传相对值（"30m"、"12h"、"7d"）。' +
            "更改后缀或域名后，旧短链仍会跳转。",
        }),
      );
    }
    case "ping":
      return c.json(rpcResult(rpc.id, {}));
    case "tools/list":
      return c.json(rpcResult(rpc.id, { tools: TOOLS }));
    case "resources/list":
      return c.json(rpcResult(rpc.id, { resources: [] }));
    case "prompts/list":
      return c.json(rpcResult(rpc.id, { prompts: [] }));
    case "tools/call": {
      const name = String(rpc.params?.name ?? "");
      const args = (rpc.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        const result = await executeTool(ctx, name, args);
        return c.json(
          rpcResult(rpc.id, {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          }),
        );
      } catch (e) {
        return c.json(
          rpcResult(rpc.id, {
            content: [{ type: "text", text: `错误：${(e as Error).message}` }],
            isError: true,
          }),
        );
      }
    }
    default:
      return c.json(rpcError(rpc.id, -32601, `方法不存在：${rpc.method}`));
  }
}
