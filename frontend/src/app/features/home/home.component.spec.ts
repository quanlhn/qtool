import { HomeComponent } from './home.component';
import { TOOL_CATALOG } from '../../core/catalog/tool-catalog';

describe('FR-01 home view model', () => {
  it('groups the same catalog objects and restores them after clearing', () => {
    const home = new HomeComponent();
    expect(home.groups()[0].tools[0]).toBe(TOOL_CATALOG[0]);
    home.query.set('nothing-matches'); expect(home.groups()).toEqual([]);
    home.query.set('BIEU TUONG'); expect(home.groups()[0].tools[0]).toBe(TOOL_CATALOG[0]);
    home.query.set(''); expect(home.groups()[0].label).toBe('Thiết kế');
  });
});
