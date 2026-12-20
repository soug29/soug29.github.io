import { LightningElement, api } from 'lwc';
import ICONS from './icons';

// Drop-in stand-in for lightning-icon: accepts the same "utility:name" format.
export default class Icon extends LightningElement {
    @api iconName;
    @api size = 'small';

    get icon() {
        const name = (this.iconName || '').split(':')[1];
        return ICONS[name] || ICONS.check;
    }

    get svgClass() {
        return `icon icon-${this.size}`;
    }
}
