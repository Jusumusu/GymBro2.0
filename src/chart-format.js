// Presentation only: source records and chart geometry retain full precision.
const formatters=new Map();
export function formatChartNumber(value,locale){
 if(typeof value!=='number'||!Number.isFinite(value))return '—';
 const key=locale===undefined?'default':JSON.stringify(locale);
 if(!formatters.has(key))formatters.set(key,new Intl.NumberFormat(locale,{maximumFractionDigits:1}));
 const formatter=formatters.get(key);
 // A recorded nonzero value should not be labeled as an exact zero.
 if(value!==0&&Math.abs(value)<.05)return value>0?'<'+formatter.format(.1):'>'+formatter.format(-.1);
 return formatter.format(value===0?0:value);
}
