export enum ToolGroup {
  Design = 'design',
  Development = 'development',
  Time = 'time',
  Personal = 'personal',
}

export enum ToolAccess {
  Public = 'public',
  Authenticated = 'authenticated',
}

export interface ToolDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly group: ToolGroup;
  readonly access: ToolAccess;
  readonly route: `/${string}`;
}

// Register each tool together with its lazy route when its feature is implemented.
export const TOOL_CATALOG: readonly ToolDefinition[] = [{
  id: 'svg-library', name: 'Thư viện SVG', description: 'Nhập, tìm và quản lý SVG cục bộ trên trình duyệt.',
  keywords: ['svg', 'icon', 'biểu tượng'], group: ToolGroup.Design, access: ToolAccess.Public, route: '/tools/svg-library',
}];

export const TOOL_GROUP_LABELS: Readonly<Record<ToolGroup, string>> = {
  [ToolGroup.Design]: 'Thiết kế', [ToolGroup.Development]: 'Lập trình',
  [ToolGroup.Time]: 'Thời gian', [ToolGroup.Personal]: 'Cá nhân',
};
