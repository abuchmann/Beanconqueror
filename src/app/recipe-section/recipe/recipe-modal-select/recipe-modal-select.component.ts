import { Component, inject, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  IonButton,
  IonCard,
  IonCheckbox,
  IonCol,
  IonContent,
  IonFooter,
  IonHeader,
  IonItem,
  IonLabel,
  IonRadio,
  IonRadioGroup,
  IonRow,
  IonSegment,
  IonSegmentButton,
  ModalController,
} from '@ionic/angular/standalone';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { Recipe } from '../../../../classes/recipe/recipe';
import { HeaderDismissButtonComponent } from '../../../../components/header/header-dismiss-button.component';
import { HeaderComponent } from '../../../../components/header/header.component';
import { UIRecipeHelper } from '../../../../services/uiRecipeHelper';
import { UIRecipeStorage } from '../../../../services/uiRecipeStorage';

@Component({
  selector: 'app-recipe-modal-select',
  templateUrl: './recipe-modal-select.component.html',
  styleUrls: ['./recipe-modal-select.component.scss'],
  imports: [
    FormsModule,
    TranslatePipe,
    IonHeader,
    IonContent,
    HeaderComponent,
    HeaderDismissButtonComponent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonCard,
    IonItem,
    IonCheckbox,
    IonRadioGroup,
    IonRadio,
    IonFooter,
    IonRow,
    IonCol,
    IonButton,
  ],
})
export class RecipeModalSelectComponent {
  private readonly modalController = inject(ModalController);
  private readonly uiRecipeStorage = inject(UIRecipeStorage);
  private readonly uiRecipeHelper = inject(UIRecipeHelper);
  private readonly translate = inject(TranslateService);

  public static COMPONENT_ID = 'recipe-model-select';

  public segment = 'open';
  public objs: Recipe[] = [];
  public multipleSelection = {};
  public radioSelection: string;
  @Input() public multiple: boolean;
  @Input() public showFinished: boolean;
  @Input() private selectedValues: string[];
  /** Optional: only offer recipes usable with this bean (plus generic ones) */
  @Input() public beanId: string;
  /** Optional: only offer recipes for this preparation */
  @Input() public preparationId: string;

  public ionViewWillEnter(): void {
    if (this.beanId || this.preparationId) {
      const usable = this.uiRecipeHelper.getRecipesForBrew(
        this.beanId,
        this.preparationId,
      );
      const finished = this.uiRecipeStorage
        .getAllEntries()
        .filter((r) => r.finished);
      this.objs = [...usable, ...finished];
    } else {
      this.objs = this.uiRecipeStorage.getAllEntries();
    }
  }

  public getSubtitle(recipe: Recipe): string {
    const beanText = recipe.isGeneric()
      ? this.translate.instant('RECIPE_SECTION.GENERIC')
      : (recipe.getBean()?.name ?? '');
    return [recipe.getPreparation()?.name, beanText]
      .filter((v) => !!v)
      .join(' · ');
  }

  public ionViewDidEnter(): void {
    if (this.multiple) {
      for (const obj of this.objs) {
        this.multipleSelection[obj.config.uuid] =
          this.selectedValues.filter((e) => e === obj.config.uuid).length > 0;
      }
    } else {
      if (this.selectedValues.length > 0) {
        this.radioSelection = this.selectedValues[0];
      }
    }
  }

  public getOpen(): Recipe[] {
    return this.objs.filter((e) => !e.finished);
  }

  public getFinished(): Recipe[] {
    return this.objs.filter((e) => e.finished);
  }

  public async choose(): Promise<void> {
    const chosenKeys: string[] = [];
    if (this.multiple) {
      for (const key in this.multipleSelection) {
        if (this.multipleSelection[key] === true) {
          chosenKeys.push(key);
        }
      }
    } else if (this.radioSelection) {
      chosenKeys.push(this.radioSelection);
    }
    let selected_text = '';

    for (const val of chosenKeys) {
      const recipe = this.uiRecipeStorage.getByUUID(val);
      if (recipe) {
        selected_text += recipe.name + ', ';
      }
    }

    selected_text = selected_text.substr(0, selected_text.lastIndexOf(', '));
    await this.modalController.dismiss(
      {
        selected_values: chosenKeys,
        selected_text: selected_text,
      },
      undefined,
      RecipeModalSelectComponent.COMPONENT_ID,
    );
  }

  public async dismiss(): Promise<void> {
    await this.modalController.dismiss(
      undefined,
      undefined,
      RecipeModalSelectComponent.COMPONENT_ID,
    );
  }
}
