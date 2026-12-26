/** Señales visuales locales. Un golpe del rey de 12 y varios de 7 pueden
 * coincidir. Avisar a 37 aún da margen para acercarse y reparar (+30).
 * Una recuperación parcial no debe apagar y encender la etiqueta. */
export class RadioWarning{
  private low=false;
  private until=0;
  private next=0;
  private wasHit=false;
  reset(){
    this.low=false;this.until=0;this.next=0;this.wasHit=false;
  }
  update(hp:number,hurt:number,calm:boolean,now:number){
    this.low=hp>0&&hp<=(this.low?49:37);
    const hit=hp>0&&hurt>.107;
    if(hit&&!this.wasHit&&!calm&&now>=this.next){
      this.until=now+177;this.next=now+540;
    }
    this.wasHit=hit;
    if(!hp||calm)this.until=0;
    return {low:this.low,hit:now<this.until};
  }
}
