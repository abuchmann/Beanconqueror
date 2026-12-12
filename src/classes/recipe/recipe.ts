import { BREW_QUANTITY_TYPES_ENUM } from '../../enums/brews/brewQuantityTypes';
import { PREPARATION_STYLE_TYPE } from '../../enums/preparations/preparationStyleTypes';
import { IReferenceGraph } from '../../interfaces/brew/iReferenceGraph';
import { IRecipe } from '../../interfaces/recipe/iRecipe';
import { UIBeanStorage } from '../../services/uiBeanStorage';
import { UIMillStorage } from '../../services/uiMillStorage';
import { UIPreparationStorage } from '../../services/uiPreparationStorage';
import { UIWaterStorage } from '../../services/uiWaterStorage';
import { Bean } from '../bean/bean';
import { ReferenceGraph } from '../brew/referenceGraph';
import { Mill } from '../mill/mill';
import { Config } from '../objectConfig/objectConfig';
import { Preparation } from '../preparation/preparation';
import { Water } from '../water/water';

export class Recipe implements IRecipe {
  public name: string;
  public note: string;
  public instructions: string;
  public favourite: boolean;
  public finished: boolean;
  public config: Config;

  public method_of_preparation: string;
  public bean: string;
  public mill: string;
  public water: string;
  public method_of_preparation_tools: Array<string>;

  public grind_size: string;
  public grind_weight: number;
  public mill_speed: number;
  public mill_timer: number;
  public mill_timer_milliseconds: number;
  public pressure_profile: string;
  public brew_temperature: number;
  public brew_temperature_time: number;
  public brew_temperature_time_milliseconds: number;
  public brew_time: number;
  public brew_time_milliseconds: number;
  public brew_quantity: number;
  public brew_quantity_type: BREW_QUANTITY_TYPES_ENUM;
  public brew_beverage_quantity: number;
  public brew_beverage_quantity_type: BREW_QUANTITY_TYPES_ENUM;
  public bean_weight_in: number;
  public coffee_type: string;
  public coffee_concentration: string;
  public coffee_first_drip_time: number;
  public coffee_first_drip_time_milliseconds: number;
  public coffee_blooming_time: number;
  public coffee_blooming_time_milliseconds: number;
  public vessel_name: string;
  public vessel_weight: number;

  public reference_flow_profile: IReferenceGraph;

  constructor() {
    this.name = '';
    this.note = '';
    this.instructions = '';
    this.favourite = false;
    this.finished = false;
    this.config = new Config();

    this.method_of_preparation = '';
    this.bean = '';
    this.mill = '';
    this.water = '';
    this.method_of_preparation_tools = [];

    this.grind_size = '';
    this.grind_weight = 0;
    this.mill_speed = 0;
    this.mill_timer = 0;
    this.mill_timer_milliseconds = 0;
    this.pressure_profile = '';
    this.brew_temperature = 0;
    this.brew_temperature_time = 0;
    this.brew_temperature_time_milliseconds = 0;
    this.brew_time = 0;
    this.brew_time_milliseconds = 0;
    this.brew_quantity = 0;
    this.brew_quantity_type = 'GR' as BREW_QUANTITY_TYPES_ENUM;
    this.brew_beverage_quantity = 0;
    this.brew_beverage_quantity_type = 'GR' as BREW_QUANTITY_TYPES_ENUM;
    this.bean_weight_in = 0;
    this.coffee_type = '';
    this.coffee_concentration = '';
    this.coffee_first_drip_time = 0;
    this.coffee_first_drip_time_milliseconds = 0;
    this.coffee_blooming_time = 0;
    this.coffee_blooming_time_milliseconds = 0;
    this.vessel_name = '';
    this.vessel_weight = 0;

    this.reference_flow_profile = new ReferenceGraph();
  }

  public initializeByObject(recipeObj: IRecipe): void {
    Object.assign(this, recipeObj);
    if (!this.method_of_preparation_tools) {
      this.method_of_preparation_tools = [];
    }
    if (!this.reference_flow_profile) {
      this.reference_flow_profile = new ReferenceGraph();
    }
  }

  /** A generic recipe is not tied to a specific bean. */
  public isGeneric(): boolean {
    return !this.bean;
  }

  public getPreparation(): Preparation | undefined {
    return Recipe.loadByUUID(
      UIPreparationStorage.getInstance(),
      this.method_of_preparation,
      Preparation,
    );
  }

  public getBean(): Bean | undefined {
    return Recipe.loadByUUID(UIBeanStorage.getInstance(), this.bean, Bean);
  }

  public getMill(): Mill | undefined {
    return Recipe.loadByUUID(UIMillStorage.getInstance(), this.mill, Mill);
  }

  public getWater(): Water | undefined {
    return Recipe.loadByUUID(UIWaterStorage.getInstance(), this.water, Water);
  }

  public getBrewRatio(): string {
    const grindWeight: number = this.grind_weight;
    let brewQuantity: number;
    if (this.getPreparation()?.style_type !== PREPARATION_STYLE_TYPE.ESPRESSO) {
      brewQuantity = this.brew_quantity;
    } else {
      brewQuantity = this.brew_beverage_quantity;
    }

    let ratio: string = '1 / ';
    if (brewQuantity > 0 && grindWeight > 0) {
      ratio += (brewQuantity / grindWeight).toFixed(2);
    } else {
      ratio += '?';
    }
    return ratio;
  }

  private static loadByUUID<T extends { initializeByObject(obj: any): void }>(
    storage: { getByUUID(uuid: string): any } | undefined,
    uuid: string,
    ctor: new () => T,
  ): T | undefined {
    if (!uuid || !storage) {
      return undefined;
    }
    const raw = storage.getByUUID(uuid);
    if (!raw) {
      return undefined;
    }
    const obj = new ctor();
    obj.initializeByObject(raw);
    return obj;
  }
}
