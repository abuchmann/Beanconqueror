import { Brew } from '../../../../classes/brew/brew';
import { ReferenceGraph } from '../../../../classes/brew/referenceGraph';
import { Preparation } from '../../../../classes/preparation/preparation';
import { PreparationTool } from '../../../../classes/preparation/preparationTool';
import { Recipe } from '../../../../classes/recipe/recipe';
import { REFERENCE_GRAPH_TYPE } from '../../../../enums/brews/referenceGraphType';
import { BrewBrewingComponent } from '../brew-brewing.component';

/**
 * Tests how the brew form applies a recipe (__loadRecipe / recipeChanged).
 * The component is created without TestBed: only the collaborators that the
 * recipe code touches are stubbed.
 */
describe('BrewBrewingComponent recipes', () => {
  let component: BrewBrewingComponent;
  let preparations: Record<string, Preparation>;
  let entries: {
    beans: Record<string, { finished: boolean }>;
    mills: Record<string, { finished: boolean }>;
    waters: Record<string, { finished: boolean }>;
    brews: Record<string, unknown>;
    graphs: Record<string, unknown>;
    recipes: Record<string, Recipe>;
  };
  let timers: Record<
    string,
    jasmine.SpyObj<{ setTime: (s: number, ms: number) => void }>
  >;
  let graphEl: jasmine.SpyObj<{
    preparationChanged: () => Promise<void>;
    applyReferenceFlowProfile: () => Promise<void>;
  }>;
  let toast: jasmine.SpyObj<{
    showInfoToast: (message: string) => Promise<void>;
  }>;

  function preparation(uuid: string, toolIds: string[] = []): Preparation {
    const p = new Preparation();
    p.config.uuid = uuid;
    p.finished = false;
    p.tools = toolIds.map((id) => {
      const t = new PreparationTool();
      t.config.uuid = id;
      return t;
    });
    return p;
  }

  function recipe(overrides: Partial<Recipe> = {}): Recipe {
    const r = new Recipe();
    r.config.uuid = 'recipe-1';
    r.name = 'Daily V60';
    r.method_of_preparation = 'prep-v60';
    Object.assign(r, overrides);
    return r;
  }

  function lookup(table: Record<string, unknown>) {
    return jasmine
      .createSpy('getByUUID')
      .and.callFake((uuid: string) => table[uuid]);
  }

  function loadRecipe(r: Recipe): Promise<void> {
    return (
      component as unknown as { __loadRecipe(r: Recipe): Promise<void> }
    ).__loadRecipe(r);
  }

  beforeEach(() => {
    preparations = {
      'prep-espresso': preparation('prep-espresso'),
      'prep-v60': preparation('prep-v60', ['tool-filter', 'tool-old']),
    };
    preparations['prep-v60'].tools[1].archived = true;
    entries = {
      beans: { 'bean-1': { finished: false }, 'bean-old': { finished: true } },
      mills: { 'mill-1': { finished: false }, 'mill-old': { finished: true } },
      waters: { 'water-1': { finished: false } },
      brews: { 'brew-ref': {} },
      graphs: {},
      recipes: {},
    };
    timers = {
      timer: jasmine.createSpyObj('timer', ['setTime']),
      brewMillTimer: jasmine.createSpyObj('millTimer', ['setTime']),
      brewTemperatureTime: jasmine.createSpyObj('tempTimer', ['setTime']),
      brewCoffeeBloomingTime: jasmine.createSpyObj('bloomTimer', ['setTime']),
      brewFirstDripTime: jasmine.createSpyObj('dripTimer', ['setTime']),
    };
    graphEl = jasmine.createSpyObj('graph', [
      'preparationChanged',
      'applyReferenceFlowProfile',
    ]);
    graphEl.preparationChanged.and.resolveTo();
    graphEl.applyReferenceFlowProfile.and.resolveTo();
    toast = jasmine.createSpyObj('toast', ['showInfoToast']);
    toast.showInfoToast.and.resolveTo();

    component = Object.create(BrewBrewingComponent.prototype);
    const brew = new Brew();
    brew.method_of_preparation = 'prep-espresso';
    brew.mill = 'mill-1';
    brew.water = 'water-1';
    brew.bean = 'bean-current';
    spyOn(brew, 'getPreparation').and.callFake(
      () => preparations[brew.method_of_preparation],
    );
    Object.assign(component, {
      data: brew,
      beanPreset: undefined,
      ...timers,
      brewBrewingGraphEl: graphEl,
      brewBrewingPreparationDeviceEl: undefined,
      uiToast: toast,
      uiPreparationStorage: { getByUUID: lookup(preparations) },
      uiBeanStorage: { getByUUID: lookup(entries.beans) },
      uiMillStorage: { getByUUID: lookup(entries.mills) },
      uiWaterStorage: { getByUUID: lookup(entries.waters) },
      uiBrewStorage: { getEntryByUUID: lookup(entries.brews) },
      uiGraphStorage: { getEntryByUUID: lookup(entries.graphs) },
      uiRecipeStorage: { getEntryByUUID: lookup(entries.recipes) },
    });
    spyOn(component, 'checkChanges');
    spyOn(component, 'setUIParams');
    spyOn(component, 'setChoosenMill');
  });

  it('copies the recipe values, switches the preparation and links the recipe', async () => {
    await loadRecipe(
      recipe({
        grind_size: '18',
        grind_weight: 15,
        brew_quantity: 250,
        mill_timer: 0,
      }),
    );

    const data = component.data;
    expect(data.method_of_preparation).toBe('prep-v60');
    expect(component.choosenPreparation).toBe(preparations['prep-v60']);
    expect(data.grind_size).toBe('18');
    expect(data.grind_weight).toBe(15);
    expect(data.brew_quantity).toBe(250);
    expect(data.recipe).toBe('recipe-1');
    expect(graphEl.preparationChanged).toHaveBeenCalled();
  });

  it('keeps the brew value for fields the recipe leaves empty', async () => {
    component.data.grind_size = '12';
    component.data.brew_temperature = 93;

    await loadRecipe(recipe({ grind_weight: 15 }));

    expect(component.data.grind_size).toBe('12');
    expect(component.data.brew_temperature).toBe(93);
  });

  it('takes over the recipe bean unless a bean was preset', async () => {
    await loadRecipe(recipe({ bean: 'bean-1' }));
    expect(component.data.bean).toBe('bean-1');

    component.data.bean = 'bean-preset';
    component.beanPreset = { config: { uuid: 'bean-preset' } } as never;
    await loadRecipe(recipe({ bean: 'bean-1' }));
    expect(component.data.bean).toBe('bean-preset');
  });

  it('ignores archived or missing linked entries', async () => {
    await loadRecipe(
      recipe({ bean: 'bean-old', mill: 'mill-old', water: 'water-gone' }),
    );

    expect(component.data.bean).toBe('bean-current');
    expect(component.data.mill).toBe('mill-1');
    expect(component.data.water).toBe('water-1');
  });

  it('keeps only active tools of the recipe preparation', async () => {
    await loadRecipe(
      recipe({
        method_of_preparation_tools: ['tool-filter', 'tool-old', 'tool-x'],
      }),
    );

    expect(component.data.method_of_preparation_tools).toEqual(['tool-filter']);
  });

  it('sets only the timers whose values the recipe defines', async () => {
    await loadRecipe(
      recipe({
        brew_time: 150,
        brew_time_milliseconds: 0,
        coffee_blooming_time: 45,
      }),
    );

    expect(timers.timer.setTime).toHaveBeenCalledWith(150, 0);
    expect(timers.brewCoffeeBloomingTime.setTime).toHaveBeenCalledWith(45, 0);
    expect(timers.brewMillTimer.setTime).not.toHaveBeenCalled();
    expect(timers.brewTemperatureTime.setTime).not.toHaveBeenCalled();
    expect(timers.brewFirstDripTime.setTime).not.toHaveBeenCalled();
  });

  it('loads an existing reference graph and drops a missing one', async () => {
    const ref = new ReferenceGraph();
    ref.type = REFERENCE_GRAPH_TYPE.BREW;
    ref.uuid = 'brew-ref';
    await loadRecipe(recipe({ reference_flow_profile: ref }));
    expect(component.data.reference_flow_profile.uuid).toBe('brew-ref');
    expect(graphEl.applyReferenceFlowProfile).toHaveBeenCalledTimes(1);

    const missing = new ReferenceGraph();
    missing.type = REFERENCE_GRAPH_TYPE.GRAPH;
    missing.uuid = 'graph-gone';
    await loadRecipe(recipe({ reference_flow_profile: missing }));
    expect(component.data.reference_flow_profile.type).toBe(
      REFERENCE_GRAPH_TYPE.NONE,
    );
  });

  it('recipeChanged applies the picked recipe and shows a toast', async () => {
    entries.recipes['recipe-1'] = recipe({ grind_weight: 16 });

    await component.recipeChanged('recipe-1');

    expect(component.data.grind_weight).toBe(16);
    expect(toast.showInfoToast).toHaveBeenCalledWith(
      'RECIPE_SECTION.TOAST_APPLIED',
    );
  });

  it('recipeChanged does nothing for an unknown recipe', async () => {
    await component.recipeChanged('nope');

    expect(component.data.recipe).toBe('');
    expect(toast.showInfoToast).not.toHaveBeenCalled();
  });

  it('clearRecipe removes only the link', () => {
    component.data.recipe = 'recipe-1';
    component.data.grind_weight = 15;
    const event = jasmine.createSpyObj('event', [
      'stopPropagation',
      'preventDefault',
    ]);

    component.clearRecipe(event);

    expect(component.data.recipe).toBe('');
    expect(component.data.grind_weight).toBe(15);
  });
});
