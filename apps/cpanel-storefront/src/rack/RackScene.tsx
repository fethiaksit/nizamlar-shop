import React from 'react';
import {ClothesRack, type ClothesRackItem} from './clothes-rack';
import {getLogoPrintForGarment} from './print';
const specs=[['Krem','tee','#F3EFE7'],['Antrasit','crewneck','#25272A'],['Kahve','sweater','#49372E'],['Siyah','tee','#18191B'],['Bej','crewneck','#B29460'],['Krem Taş','sweater','#D8CEBE']] as const;
const items: ClothesRackItem[]=specs.map(([name,kind,colour])=>({name:'Nizamlar DTF Atelier · '+name,kind,colour,print:getLogoPrintForGarment(kind,name)}));
export default function RackScene(){return <ClothesRack items={items} theme="dark" restAngle={52} gap={10} activeScale={1.08} size={0.42} breeze={0.2} flow={1} rail="brass" hanger="wood" showCaption={false} showSelectionAction={false} detail={false} className="h-full w-full"/>}
