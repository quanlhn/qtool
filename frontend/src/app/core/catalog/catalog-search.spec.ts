import { normalizeCatalogText, searchCatalog } from './catalog-search';
import { TOOL_CATALOG, ToolAccess, ToolGroup } from './tool-catalog';

describe('FR-01-P01/P02/P03 catalog', () => {
  it('normalizes Vietnamese accents, đ and case', () => {
    expect(normalizeCatalogText('ĐỒ DÙNG')).toBe('do dung');
  });
  it('searches names and individual keywords from the shared catalog', () => {
    for (const query of ['', 'THU VIEN SVG', 'icon', 'BIEU TUONG']) {
      expect(searchCatalog(TOOL_CATALOG, query)).toEqual(TOOL_CATALOG);
    }
    expect(TOOL_CATALOG).toHaveLength(1);
    expect(TOOL_CATALOG[0]).toMatchObject({ id: 'svg-library', group: ToolGroup.Design, access: ToolAccess.Public, route: '/tools/svg-library' });
    expect(searchCatalog(TOOL_CATALOG, '[')).toEqual([]);
  });
});
