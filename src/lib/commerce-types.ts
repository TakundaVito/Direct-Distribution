export type CartLine={slug:string;quantity:number};
export type QuoteLine={slug:string;name:string;quantity:number;unitCents:number;image:string};
export type ShippingEstimate={minDays:number;maxDays:number;earliest:string;latest:string;note:string};
export type Quote={preview:boolean;ready:boolean;message?:string;revision?:string;lines:QuoteLine[];subtotalCents:number;shippingCents:number|null;taxCents:number|null;totalCents:number|null;currency:'CAD';services:{id:string;name:string;rateCents:number}[];service:string|null;estimate:ShippingEstimate|null};
