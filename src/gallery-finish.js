import {applyManufacturedFinish} from './manufactured-finishes.js';
/* Gallery material specifications: neutral light, distinct manufactured finishes.
 * Display coatings do not change model geometry or the numerical experiment. */
export function gallerySurface(name){
 if(/^machined_foundation/.test(name))return 'foundation';
 // Only the metal breadboard gets a deck override. Optical sample platforms
 // and insulating circuit supports retain their authored material family.
 if(/^perforated_breadboard/.test(name))return 'deck';
 return '';
}
export function galleryMaterial(m,surface='',options={}){
 const n=m.name.toLowerCase();
 if(m.transmission>0||m.opacity<.9)return m;
 let kind='';
 if(surface==='foundation')kind='powder-coat';
 else if(surface==='deck')kind='aluminium';
 else if(/recessed graphite|etched dark|laser engraved/.test(n))kind='inscription';
 else if(/warm white instrument ink/.test(n))kind='white-ink';
 else if(/graphite silicone cable/.test(n))kind='silicone-black';
 else if(/vermilion silicone|red silicone cable/.test(n))kind='silicone-red';
 else if(/positive terminal oxide/.test(n))kind='terminal-red';
 else if(/negative terminal enamel/.test(n))kind='terminal-black';
 else if(/pine instrument enamel|seu instrument enamel|controller enamel|powder coat/.test(n))kind='powder-coat';
 else if(/warm enamel fascia/.test(n))kind='enamel-fascia';
 else if(/controller satin face/.test(n))kind='aluminium';
 else if(/varnished copper|magnet wire|enamelled copper/.test(n))kind='varnished-copper';
 else if(/nickel chromium resistance/.test(n))kind='resistance-wire';
 else if(/oxygen free copper/.test(n))kind='copper';
 else if(/brass/.test(n))kind='brass';
 else if(/alumina|porcelain|ceramic/.test(n))kind='ceramic';
 else if(/natural machined peek/.test(n))kind='peek';
 else if(/rubber|elastomer/.test(n))kind='rubber';
 else if(/acetal|black phenolic/.test(n))kind='acetal';
 else if(/black peek/.test(n))kind='black-peek';
 else if(/bead blasted hard anodize/.test(n))kind='blasted-anodized';
 else if(/titanium/.test(n))kind='titanium';
 else if(/isostatic graphite/.test(n))kind='graphite';
 else if(/hard anodiz|graphite/.test(n))kind='anodized';
 else if(/nickel electron optics/.test(n))kind='polished-nickel';
 else if(/nickel|stainless steel|ground steel/.test(n))kind='nickel-steel';
 else if(/machined aluminium|brushed 6061/.test(n))kind='aluminium';
 else if(/glass epoxy circuit/.test(n))kind='epoxy-laminate';
 if(kind)applyManufacturedFinish(m,kind,options);
 return m;
}
