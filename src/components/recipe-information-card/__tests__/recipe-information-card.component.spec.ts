import { Recipe } from '../../../classes/recipe/recipe';
import { RECIPE_ACTION } from '../../../enums/recipe/recipeActions';
import { RecipeInformationCardComponent } from '../recipe-information-card.component';

describe('RecipeInformationCardComponent', () => {
  let card: RecipeInformationCardComponent;
  let recipe: Recipe;
  let storage: { update: jasmine.Spy };
  let helper: {
    deleteRecipe: jasmine.Spy;
    editRecipe: jasmine.Spy;
    getAllBrewsForThisRecipe: jasmine.Spy;
  };
  let brewHelper: {
    addBrewWithRecipe: jasmine.Spy;
    showAssociatedBrews: jasmine.Spy;
  };
  let alert: { showConfirm: jasmine.Spy; withLoadingSpinner: jasmine.Spy };
  let toast: { showInfoToast: jasmine.Spy };

  interface CardInternals {
    internalAction(action: RECIPE_ACTION): Promise<void>;
    buildActions(): { role: RECIPE_ACTION; visible?: boolean }[];
  }

  function internals(): CardInternals {
    return card as unknown as CardInternals;
  }

  function run(action: RECIPE_ACTION): Promise<void> {
    return internals().internalAction(action);
  }

  function visibleRoles(): RECIPE_ACTION[] {
    return internals()
      .buildActions()
      .filter((a) => a.visible !== false)
      .map((a) => a.role);
  }

  beforeEach(() => {
    recipe = new Recipe();
    recipe.config.uuid = 'r-1';
    recipe.name = 'Hoffmann';

    storage = { update: jasmine.createSpy('update').and.resolveTo(true) };
    helper = {
      deleteRecipe: jasmine.createSpy('deleteRecipe').and.resolveTo(),
      editRecipe: jasmine.createSpy('editRecipe').and.resolveTo(),
      getAllBrewsForThisRecipe: jasmine
        .createSpy('getAllBrewsForThisRecipe')
        .and.returnValue([]),
    };
    brewHelper = {
      addBrewWithRecipe: jasmine.createSpy('addBrewWithRecipe').and.resolveTo(),
      showAssociatedBrews: jasmine
        .createSpy('showAssociatedBrews')
        .and.resolveTo(),
    };
    alert = {
      showConfirm: jasmine.createSpy('showConfirm').and.resolveTo('YES'),
      withLoadingSpinner: jasmine
        .createSpy('withLoadingSpinner')
        .and.callFake(async (fn: () => Promise<void>) => fn()),
    };
    toast = { showInfoToast: jasmine.createSpy('showInfoToast') };

    card = Object.create(RecipeInformationCardComponent.prototype);
    Object.assign(card, {
      recipe,
      uiRecipeStorage: storage,
      uiRecipeHelper: helper,
      uiBrewHelper: brewHelper,
      uiAlert: alert,
      uiToast: toast,
      uiAnalytics: { trackEvent: jasmine.createSpy('trackEvent') },
    });
  });

  it('should open a brew prefilled from the recipe', async () => {
    await run(RECIPE_ACTION.BREW);

    expect(brewHelper.addBrewWithRecipe).toHaveBeenCalledWith(recipe);
  });

  it('should offer brewing only for active recipes', () => {
    expect(visibleRoles()).toContain(RECIPE_ACTION.BREW);
    expect(visibleRoles()).toContain(RECIPE_ACTION.ARCHIVE);

    recipe.finished = true;

    expect(visibleRoles()).not.toContain(RECIPE_ACTION.BREW);
    expect(visibleRoles()).toContain(RECIPE_ACTION.UNARCHIVE);
  });

  it('should toggle favourite and save', async () => {
    await run(RECIPE_ACTION.FAVOURITE);
    expect(recipe.favourite).toBeTrue();

    await run(RECIPE_ACTION.UNFAVOURITE);
    expect(recipe.favourite).toBeFalse();
    expect(storage.update).toHaveBeenCalledTimes(2);
  });

  it('should archive and restore with a toast', async () => {
    await run(RECIPE_ACTION.ARCHIVE);
    expect(recipe.finished).toBeTrue();
    expect(toast.showInfoToast).toHaveBeenCalledWith(
      'RECIPE_SECTION.TOAST_ARCHIVED',
    );

    await run(RECIPE_ACTION.UNARCHIVE);
    expect(recipe.finished).toBeFalse();
    expect(toast.showInfoToast).toHaveBeenCalledWith(
      'RECIPE_SECTION.TOAST_RESTORED',
    );
  });

  it('should show the brews that used the recipe', async () => {
    await run(RECIPE_ACTION.SHOW_BREWS);

    expect(brewHelper.showAssociatedBrews).toHaveBeenCalledWith(
      'r-1',
      'recipe',
    );
  });

  it('should delete only after confirmation', async () => {
    alert.showConfirm.and.resolveTo('NO');
    await run(RECIPE_ACTION.DELETE);
    expect(helper.deleteRecipe).not.toHaveBeenCalled();

    alert.showConfirm.and.resolveTo('YES');
    await run(RECIPE_ACTION.DELETE);
    expect(helper.deleteRecipe).toHaveBeenCalledWith(recipe);
    expect(toast.showInfoToast).toHaveBeenCalledWith(
      'RECIPE_SECTION.TOAST_DELETED',
    );
  });
});
