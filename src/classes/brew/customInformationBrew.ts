import { ICustomInformationBrew } from '../../interfaces/brew/ICustomInformationBrew';
import type { IHandoffImport } from '../../interfaces/brew/IHandoff';

export class CustomInformationBrew implements ICustomInformationBrew {
  public visualizer_id: string;
  public imported?: IHandoffImport;
  public mqtt_published: boolean;

  constructor() {
    this.visualizer_id = '';
    this.mqtt_published = false;
  }
}
