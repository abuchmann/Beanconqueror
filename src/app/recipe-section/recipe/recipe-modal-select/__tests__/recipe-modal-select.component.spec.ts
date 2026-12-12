import { Recipe } from '../../../../../classes/recipe/recipe';
import { RecipeModalSelectComponent } from '../recipe-modal-select.component';

describe('RecipeModalSelectComponent', () => {
  let component: RecipeModalSelectComponent;
  let all: Recipe[];
  let getRecipesForBrew: jasmine.Spy;
  let dismiss: jasmine.Spy;

  function recipe(uuid: string, finished = false): Recipe {
    const r = new Recipe();
    r.config.uuid = uuid;
    r.name = uuid.toUpperCase();
    r.finished = finished;
    return r;
  }

  beforeEach(() => {
    all = [recipe('a'), recipe('b'), recipe('old', true)];
    getRecipesForBrew = jasmine
      .createSpy('getRecipesForBrew')
      .and.returnValue([all[1]]);
    dismiss = jasmine.createSpy('dismiss').and.resolveTo(true);

    component = Object.create(RecipeModalSelectComponent.prototype);
    Object.assign(component, {
      modalController: { dismiss },
      uiRecipeStorage: {
        getAllEntries: () => all,
        getByUUID: (uuid: string) => all.find((r) => r.config.uuid === uuid),
      },
      uiRecipeHelper: { getRecipesForBrew },
      translate: { instant: (key: string) => key },
      objs: [],
      multipleSelection: {},
      selectedValues: [],
    });
  });

  it('should offer every recipe without a bean or preparation filter', () => {
    component.ionViewWillEnter();

    expect(getRecipesForBrew).not.toHaveBeenCalled();
    expect(component.getOpen().length).toBe(2);
    expect(component.getFinished().length).toBe(1);
  });

  it('should offer only usable recipes, plus archived ones, for a bean', () => {
    component.beanId = 'bean-1';

    component.ionViewWillEnter();

    expect(getRecipesForBrew).toHaveBeenCalledWith('bean-1', undefined);
    expect(component.getOpen().map((r) => r.config.uuid)).toEqual(['b']);
    expect(component.getFinished().map((r) => r.config.uuid)).toEqual(['old']);
  });

  it('should preselect the current value', () => {
    (component as any).selectedValues = ['b'];
    component.ionViewWillEnter();

    component.ionViewDidEnter();

    expect(component.radioSelection).toBe('b');
  });

  it('should return the chosen recipe with its name', async () => {
    component.radioSelection = 'a';

    await component.choose();

    expect(dismiss).toHaveBeenCalledWith(
      { selected_values: ['a'], selected_text: 'A' },
      undefined,
      RecipeModalSelectComponent.COMPONENT_ID,
    );
  });

  it('should return several recipes in multiple mode', async () => {
    component.multiple = true;
    component.multipleSelection = { a: true, b: false, old: true };

    await component.choose();

    expect(dismiss.calls.mostRecent().args[0]).toEqual({
      selected_values: ['a', 'old'],
      selected_text: 'A, OLD',
    });
  });

  it('should return nothing when nothing is chosen', async () => {
    await component.choose();

    expect(dismiss.calls.mostRecent().args[0]).toEqual({
      selected_values: [],
      selected_text: '',
    });
  });

  it('should describe the preparation and bean in the subtitle', () => {
    const generic = recipe('g');
    spyOn(generic, 'getPreparation').and.returnValue({ name: 'V60' } as any);
    const specific = recipe('s');
    specific.bean = 'bean-1';
    spyOn(specific, 'getPreparation').and.returnValue(undefined);
    spyOn(specific, 'getBean').and.returnValue({ name: 'Guji' } as any);

    expect(component.getSubtitle(generic)).toBe('V60 · RECIPE_SECTION.GENERIC');
    expect(component.getSubtitle(specific)).toBe('Guji');
  });
});
