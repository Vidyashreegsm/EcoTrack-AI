import {useEffect,useMemo,useState} from "react";
import {Leaf, Plus, CarFront, Zap, Utensils, ShoppingBag, Target, TrendingDown, Trash2, RefreshCw, Sparkles, Activity, CalendarDays, ArrowUpRight, X, CheckCircle2, LoaderCircle} from "lucide-react";
import {ResponsiveContainer,AreaChart,Area,XAxis,YAxis,Tooltip,CartesianGrid,PieChart,Pie,Cell} from "recharts";

const API="http://localhost:8000/api";
const meta={
 transport:{label:"Transport",icon:CarFront,types:{car:"Car",motorbike:"Motorbike",bus:"Bus",train:"Train",flight:"Flight",walk_cycle:"Walk / cycle"}},
 energy:{label:"Home energy",icon:Zap,types:{electricity:"Electricity",lpg:"LPG",natural_gas:"Natural gas"}},
 food:{label:"Food",icon:Utensils,types:{beef_lamb:"Beef / lamb",chicken:"Chicken",vegetarian:"Vegetarian",vegan:"Vegan",dairy:"Dairy"}},
 shopping:{label:"Shopping",icon:ShoppingBag,types:{clothing:"Clothing",electronics:"Electronics",household:"Household goods"}}
};
const colors=["#7bd6a5","#7ca9e8","#e9b86d","#b19bf5"];
const today=()=>new Date().toISOString().slice(0,10);
function fmt(n){return Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:1});}
function Stat({icon:Icon,label,value,unit,caption}){return <div className="stat"><div className="stat-icon"><Icon size={18}/></div><div className="stat-content"><span>{label}</span><strong>{value}<small>{unit}</small></strong><em>{caption}</em></div></div>}

export default function App(){
 const [data,setData]=useState(null),[activities,setActivities]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[showForm,setShowForm]=useState(false),[busy,setBusy]=useState(false),[target,setTarget]=useState("35"),[toast,setToast]=useState("");
 const [form,setForm]=useState({activity_date:today(),category:"transport",activity_type:"car",quantity:"5",note:""});
 const [options,setOptions]=useState(null);
 async function request(path,opts={}){const r=await fetch(API+path,opts);const d=await r.json();if(!r.ok)throw new Error(d.detail||"Request failed");return d;}
 async function refresh(){try{const [d,a,o]=await Promise.all([request("/dashboard"),request("/activities"),request("/options")]);setData(d);setActivities(a);setOptions(o);setTarget(String(d.weekly_target));setError("");}catch(e){setError(e.message+" — start the backend server.");}finally{setLoading(false);}}
 useEffect(()=>{refresh();},[]);
 const factor=options?.factors?.[form.category]?.[form.activity_type]||0;
 const estimate=(Number(form.quantity)||0)*factor;
 const categoryData=useMemo(()=>data?.categories?.map(x=>({...x,name:meta[x.category]?.label||x.category}))||[],[data]);
 async function submit(e){e.preventDefault();setBusy(true);try{await request("/activities",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,quantity:Number(form.quantity)})});setShowForm(false);setToast("Activity saved successfully");await refresh();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function remove(id){try{await request(`/activities/${id}`,{method:"DELETE"});await refresh();setToast("Activity deleted");}catch(e){setError(e.message);}}
 async function demo(){try{await request("/demo",{method:"POST"});await refresh();setToast("Demo activities loaded");}catch(e){setError(e.message);}}
 async function saveGoal(e){e.preventDefault();try{await request("/goals",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({weekly_target:Number(target)})});await refresh();setToast("Weekly goal updated");}catch(e){setError(e.message);}}
 const todayTotal=data?.daily?.find(x=>x.full_date===today())?.emissions||0;
 return <div className="shell">
  <aside className="sidebar"><div className="logo"><div className="logo-icon"><Leaf size={21}/></div><div><b>eco<span>track</span></b><small>IMPACT DASHBOARD</small></div></div>
   <div className="nav-label">OVERVIEW</div><div className="nav active"><Activity size={17}/> Dashboard</div><div className="nav"><Leaf size={17}/> My footprint</div><div className="nav"><Target size={17}/> Weekly goals</div>
   <div className="side-note"><div className="note-leaf"><Leaf size={17}/></div><b>Small steps matter.</b><p>Understand your impact. Make more informed choices.</p></div>
   <div className="sidebar-foot">ECOTRACK <span>v1.0.0</span></div>
  </aside>
  <main className="main">
   <header className="header"><div><div className="eyebrow">MONITOR YOUR EVERYDAY IMPACT</div><h1>Your footprint, <span>in focus.</span></h1><p>A clearer view of the carbon emissions behind your daily choices.</p></div><div className="header-actions"><button className="soft-btn" onClick={demo}><Sparkles size={15}/> Load demo</button><button className="primary-btn" onClick={()=>setShowForm(true)}><Plus size={16}/> Log activity</button></div></header>
   {error&&<div className="error"><X size={15}/>{error}<button onClick={()=>setError("")}>Dismiss</button></div>}
   {toast&&<div className="toast"><CheckCircle2 size={15}/>{toast}<button onClick={()=>setToast("")}><X size={14}/></button></div>}
   {loading?<div className="loading"><LoaderCircle className="spin"/> Loading your dashboard…</div>:<>
    <section className="stats">
     <Stat icon={Leaf} label="Total footprint" value={fmt(data?.totals.all_time)} unit="kg CO₂e" caption="Across all logged activities"/>
     <Stat icon={CalendarDays} label="This week" value={fmt(data?.totals.this_week)} unit="kg CO₂e" caption={`${data?.totals.activity_count||0} activities logged overall`}/>
     <Stat icon={Zap} label="This month" value={fmt(data?.totals.this_month)} unit="kg CO₂e" caption="Month-to-date emissions"/>
     <Stat icon={TrendingDown} label="Today's impact" value={fmt(todayTotal)} unit="kg CO₂e" caption="Based on entries for today"/>
    </section>
    <section className="charts">
     <div className="panel trend-panel"><div className="panel-head"><div><h3>Weekly emissions trend</h3><p>Your daily carbon footprint over the last 7 days</p></div><span className="tag"><i/> LIVE DATA</span></div>
      <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data?.daily||[]} margin={{top:12,right:10,left:-18,bottom:0}}><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#65c996" stopOpacity={.28}/><stop offset="100%" stopColor="#65c996" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#253a34"/><XAxis dataKey="date" tick={{fill:"#849b91",fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#849b91",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#14231e",border:"1px solid #345447",borderRadius:9,color:"#eaf4ee"}} formatter={v=>[`${v} kg CO₂e`,"Emissions"]}/><Area type="monotone" dataKey="emissions" stroke="#78d6a4" strokeWidth={2.5} fill="url(#areaFill)"/></AreaChart></ResponsiveContainer></div>
     </div>
     <div className="panel breakdown-panel"><div className="panel-head"><div><h3>Where it comes from</h3><p>Emissions by activity category</p></div></div>
      {categoryData.length?<><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="emissions" nameKey="name" innerRadius={57} outerRadius={82} paddingAngle={3} stroke="none">{categoryData.map((x,i)=><Cell key={x.category} fill={colors[Object.keys(meta).indexOf(x.category)]||colors[i%4]}/>)}</Pie><Tooltip contentStyle={{background:"#14231e",border:"1px solid #345447",borderRadius:9,color:"#eaf4ee"}} formatter={v=>[`${v} kg CO₂e`,"Emissions"]}/></PieChart></ResponsiveContainer><div className="donut-center"><b>{fmt(data?.totals.all_time)}</b><small>kg CO₂e</small></div></div><div className="legend">{categoryData.map((x,i)=><div key={x.category}><span style={{background:colors[Object.keys(meta).indexOf(x.category)]||colors[i%4]}}/>{x.name}<b>{fmt(x.emissions)}</b></div>)}</div></>:<div className="empty-mini"><Leaf size={25}/><b>No category data yet</b><span>Log an activity to see your breakdown.</span></div>}
     </div>
    </section>
    <section className="lower">
     <div className="panel goal-panel"><div className="panel-head"><div><h3>Weekly footprint goal</h3><p>Keep your weekly emissions within your chosen target</p></div><Target size={18}/></div>
      <div className="goal-number"><b>{fmt(data?.totals.this_week)}</b><span> / {fmt(data?.weekly_target)} kg CO₂e</span></div><div className="goal-track"><i style={{width:`${data?.weekly_progress_pct||0}%`}}/></div><div className="goal-foot"><span>{data?.weekly_progress_pct||0}% of weekly target used</span><form onSubmit={saveGoal}><input aria-label="Weekly target" type="number" min="1" step="1" value={target} onChange={e=>setTarget(e.target.value)}/><button>Update goal</button></form></div>
     </div>
     <div className="panel tips-panel"><div className="panel-head"><div><h3>Ideas for a lighter footprint</h3><p>Practical ideas based on your logged categories</p></div><Sparkles size={18}/></div>{data?.tips?.map((t,i)=><div className="tip" key={i}><div><Leaf size={15}/></div><p>{t}</p></div>)}</div>
    </section>
    <section className="panel activity-panel"><div className="panel-head"><div><h3>Recent activity</h3><p>Your latest footprint entries</p></div><button className="text-btn" onClick={refresh}><RefreshCw size={14}/> Refresh</button></div>
     {activities.length?<div className="activity-list">{activities.slice(0,8).map(a=>{const M=meta[a.category];const Icon=M?.icon||Leaf;return <div className="activity-row" key={a.id}><div className="activity-icon"><Icon size={17}/></div><div className="activity-desc"><b>{M?.types[a.activity_type]||a.activity_type}</b><small>{a.note||M?.label} · {a.activity_date} · {fmt(a.quantity)} {a.unit}</small></div><strong>{fmt(a.emissions)} <small>kg CO₂e</small></strong><button className="delete-btn" aria-label="Delete activity" onClick={()=>remove(a.id)}><Trash2 size={15}/></button></div>})}</div>:<div className="empty-list">No activities yet. Add your first activity or load the demo data.</div>}
    </section>
   </>}
   <footer>EcoTrack <span>•</span> Estimates use illustrative average emission factors. <b>For awareness, not official carbon accounting.</b><span className="foot-right">BUILT FOR A MORE SUSTAINABLE TOMORROW</span></footer>
  </main>
  {showForm&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false)}}><div className="modal"><div className="modal-head"><div><div className="eyebrow">NEW FOOTPRINT ENTRY</div><h2>Log an activity</h2></div><button className="close-btn" onClick={()=>setShowForm(false)}><X size={18}/></button></div>
   <form onSubmit={submit} className="entry-form"><label>Date<input type="date" required value={form.activity_date} onChange={e=>setForm({...form,activity_date:e.target.value})}/></label>
    <label>Category<select value={form.category} onChange={e=>{const c=e.target.value;setForm({...form,category:c,activity_type:Object.keys(meta[c].types)[0]})}}>{Object.entries(meta).map(([k,v])=><option value={k} key={k}>{v.label}</option>)}</select></label>
    <label>Activity<select value={form.activity_type} onChange={e=>setForm({...form,activity_type:e.target.value})}>{Object.entries(meta[form.category].types).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <label>Quantity ({options?.units?.[form.category]?.[form.activity_type]||"units"})<input type="number" min="0.01" max="100000" step="any" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
    <label className="full">Note (optional)<input maxLength="180" placeholder="e.g. Commute to college" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></label>
    <div className="estimate"><span>Estimated emissions</span><b>{fmt(estimate)} <small>kg CO₂e</small></b><em>Illustrative factor: {factor} kg CO₂e per unit</em></div>
    <div className="modal-actions"><button type="button" className="soft-btn" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary-btn" disabled={busy}>{busy?"Saving…":<><Plus size={15}/> Save activity</>}</button></div>
   </form>
  </div></div>}
 </div>
}
