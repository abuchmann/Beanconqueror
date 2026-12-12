import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  inject,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonMenuButton,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bookOutline } from 'ionicons/icons';

import { TranslatePipe } from '@ngx-translate/core';
import { AgVirtualScrollComponent } from 'ag-virtual-scroll';

import { Recipe } from '../../../classes/recipe/recipe';
import { HeaderButtonComponent } from '../../../components/header/header-button.component';
import { HeaderComponent } from '../../../components/header/header.component';
import { RecipeInformationCardComponent } from '../../../components/recipe-information-card/recipe-information-card.component';
import { UIRecipeHelper } from '../../../services/uiRecipeHelper';
import { UIRecipeStorage } from '../../../services/uiRecipeStorage';

@Component({
  selector: 'app-recipe',
  templateUrl: './recipe.page.html',
  styleUrls: ['./recipe.page.scss'],
  imports: [
    FormsModule,
    AgVirtualScrollComponent,
    RecipeInformationCardComponent,
    TranslatePipe,
    HeaderComponent,
    HeaderButtonComponent,
    IonHeader,
    IonMenuButton,
    IonContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonIcon,
  ],
})
export class RecipePage {
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly uiRecipeHelper = inject(UIRecipeHelper);

  public openRecipes: Recipe[] = [];
  public finishedRecipes: Recipe[] = [];

  @ViewChild('recipeContent', { read: ElementRef })
  public recipeContent: ElementRef;

  @ViewChild('openScroll', { read: AgVirtualScrollComponent, static: false })
  public openScroll: AgVirtualScrollComponent;
  @ViewChild('archivedScroll', {
    read: AgVirtualScrollComponent,
    static: false,
  })
  public archivedScroll: AgVirtualScrollComponent;

  public segment = 'open';
  public searchText = '';

  constructor() {
    addIcons({ bookOutline });
  }

  public ionViewWillEnter(): void {
    this.load();
  }

  public load(): void {
    this.__initialize();
    this.changeDetectorRef.detectChanges();
    this.retriggerScroll();
  }

  public segmentChanged() {
    this.retriggerScroll();
  }

  public searchChanged() {
    this.load();
  }

  @HostListener('window:resize')
  @HostListener('window:orientationchange')
  public onOrientationChange() {
    this.retriggerScroll();
  }

  private retriggerScroll() {
    setTimeout(() => {
      const el = this.recipeContent?.nativeElement;
      const scrollComponent: AgVirtualScrollComponent =
        this.openScroll ?? this.archivedScroll;
      if (!el || !scrollComponent) {
        return;
      }

      scrollComponent.el.style.height =
        el.offsetHeight - scrollComponent.el.offsetTop + 'px';

      // Same workaround as the other list pages: the virtual scroll sometimes
      // renders 0 items after initialization until it is refreshed once.
      if (scrollComponent.items.length === 0) {
        scrollComponent.refreshData();
      }
    }, 250);
  }

  public async triggerAction(): Promise<void> {
    this.load();
  }

  public async add() {
    await this.uiRecipeHelper.addRecipe();
    this.load();
  }

  private matchesSearch(recipe: Recipe, search: string): boolean {
    if (!search) {
      return true;
    }
    const haystack = [
      recipe.name,
      recipe.getPreparation()?.name,
      recipe.getBean()?.name,
      recipe.getBean()?.roaster,
    ]
      .filter((v) => !!v)
      .join(' ')
      .toLowerCase();
    return haystack.includes(search);
  }

  private __initialize(): void {
    const search = this.searchText.trim().toLowerCase();
    const recipes = this.uiRecipeStorage
      .getAllEntries()
      .filter((r) => this.matchesSearch(r, search))
      .sort((a, b) => {
        if (a.favourite !== b.favourite) {
          return a.favourite ? -1 : 1;
        }
        return a.name.localeCompare(b.name, undefined, {
          sensitivity: 'base',
        });
      });

    this.openRecipes = recipes.filter((r) => !r.finished);
    this.finishedRecipes = recipes.filter((r) => r.finished);
  }
}

export default RecipePage;
