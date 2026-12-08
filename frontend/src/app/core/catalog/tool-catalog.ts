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
export const TOOL_CATALOG: readonly ToolDefinition[] = [];
