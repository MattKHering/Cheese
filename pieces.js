const forms={
p:'M12 36Q12 31 17 28L19 23C10 16 16 6 22.5 6S35 16 26 23L28 28Q33 31 33 36Z',
r:'M12 36L15 30V18L10 14V6H16V11H20V6H25V11H29V6H35V14L30 18V30L33 36Z',
b:'M11 36Q14 31 19 29L18 26C7 20 19 11 21 9A3 3 0 1 1 24 9C26 11 38 20 27 26L26 29Q31 31 34 36Z',
n:'M11 36C11 30 23 28 22 19Q19 24 15 24L11 27Q6 27 6 22L13 13 14 8 18 10 21 5 23 10C35 10 36 26 35 36Z',
q:'M13 36L15 30 8 14 17 22 16 11 20 20 22.5 9 25 20 29 11 28 22 37 14 30 30 32 36Z',
k:'M12 36L14 29C1 16 14 10 21 17L19 12H26L24 17C31 10 44 16 31 29L33 36Z'}
const lines={p:'M17 28H28',r:'M15 18H30M15 30H30',n:'M15 16l1-1M11 22h.2M25 14Q32 16 31 30',b:'M17 26H28M17 29H28M25 14l-5 6',k:'M14 29Q22 25 31 29M22.5 17V26M15 32Q22 28 30 32',q:'M14 28Q22 25 31 28M15 31H30'}
export function piece(p){
let w=p.color=='w',t=p.type
return '<svg viewBox="0 0 45 45" class="piece" stroke="#181a1d" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="'+(w?'#fffdf4':'#303236')+'">'+(t=='k'?'<path d="M22.5 4V12M19 7H26" stroke-width="3"/>':'')+'<path d="'+forms[t]+'"/>'+(t=='q'?[[8,13],[16,10],[22.5,7],[29,10],[37,13]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.1"/>').join(''):'')+'<path d="M9 40Q8 35 13 34H32Q37 35 36 40Z"/><path fill="none" stroke-width="1.6" stroke="'+(w?'#22252a':'#b6b7b4')+'" d="'+lines[t]+'M13 34H32"/></svg>'}
