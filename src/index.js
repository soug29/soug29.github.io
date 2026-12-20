import { createElement } from 'lwc';
import Portfolio from 'my/portfolio';

document.querySelector('#main').appendChild(createElement('my-portfolio', { is: Portfolio }));
