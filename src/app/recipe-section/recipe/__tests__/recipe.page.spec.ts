import { Recipe } from '../../../../classes/recipe/recipe';
import { RecipePage } from '../recipe.page';

describe('RecipePage', () => {
  let page: RecipePage;
  let entries: Recipe[];

  function recipe(
    name: string,
    opts: {
      favourite?: boolean;
      finished?: boolean;
      prep?: string;
      bean?: string;
      roaster?: string;
    } = {},
  ): Recipe {
    const r = new Recipe();
    r.config.uuid = name;
    r.name = name;
    r.favourite = !!opts.favourite;
    r.finished = !!opts.finished;
    spyOn(r, 'getPreparation').and.returnValue(
      opts.prep ? ({ name: opts.prep } as any) : undefined,
    );
    spyOn(r, 'getBean').and.returnValue(
      opts.bean
        ? ({ name: opts.bean, roaster: opts.roaster } as any)
        : undefined,
    );
    return r;
  }

  function names(list: Recipe[]): string[] {
    return list.map((r) => r.name);
  }

  beforeEach(() => {
    entries = [];
    page = Object.create(RecipePage.prototype);
    Object.assign(page, {
      uiRecipeStorage: { getAllEntries: () => entries },
      changeDetectorRef: { detectChanges: jasmine.createSpy('detectChanges') },
      openRecipes: [],
      finishedRecipes: [],
      searchText: '',
      segment: 'open',
    });
    // The scroll workaround needs a rendered view; not relevant here.
    spyOn(page as any, 'retriggerScroll');
  });

  it('should list favourites first, then by name ignoring case', () => {
    // Arrange
    entries = [
      recipe('banana'),
      recipe('Cherry', { favourite: true }),
      recipe('apple'),
      recipe('Zebra', { favourite: true }),
    ];

    // Act
    page.load();

    // Assert
    expect(names(page.openRecipes)).toEqual([
      'Cherry',
      'Zebra',
      'apple',
      'banana',
    ]);
  });

  it('should split archived recipes into their own list', () => {
    // Arrange
    entries = [recipe('A'), recipe('B', { finished: true }), recipe('C')];

    // Act
    page.load();

    // Assert
    expect(names(page.openRecipes)).toEqual(['A', 'C']);
    expect(names(page.finishedRecipes)).toEqual(['B']);
  });

  it('should search name, preparation, bean and roaster', () => {
    // Arrange
    entries = [
      recipe('Hoffmann', { prep: 'V60' }),
      recipe('Morning', { prep: 'Aeropress', bean: 'Guji' }),
      recipe('Evening', {
        prep: 'Kalita',
        bean: 'Huila',
        roaster: 'Rösterei X',
      }),
    ];

    // Act / Assert
    page.searchText = '  v60 ';
    page.searchChanged();
    expect(names(page.openRecipes)).toEqual(['Hoffmann']);

    page.searchText = 'GUJI';
    page.searchChanged();
    expect(names(page.openRecipes)).toEqual(['Morning']);

    page.searchText = 'rösterei';
    page.searchChanged();
    expect(names(page.openRecipes)).toEqual(['Evening']);

    page.searchText = 'nothing';
    page.searchChanged();
    expect(page.openRecipes).toEqual([]);

    page.searchText = '';
    page.searchChanged();
    expect(page.openRecipes.length).toBe(3);
  });

  it('should reload after adding a recipe', async () => {
    // Arrange
    const addRecipe = jasmine
      .createSpy('addRecipe')
      .and.callFake(async () => entries.push(recipe('New')));
    (page as any).uiRecipeHelper = { addRecipe };

    // Act
    await page.add();

    // Assert
    expect(addRecipe).toHaveBeenCalled();
    expect(names(page.openRecipes)).toEqual(['New']);
  });
});
