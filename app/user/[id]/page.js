"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

const avatarEmoji={flower:"🌸",smiley:"😊",heart:"💗",sun:"🌞",cloud:"☁️",star:"⭐"};
function Avatar({profile,size=82}){const fallback=avatarEmoji[profile?.avatar_seed]||"🌸";return profile?.avatar_url?<img className="avatar" style={{width:size,height:size}} src={profile.avatar_url} alt=""/>:<div className="avatar avatar-fallback" style={{width:size,height:size}}>{fallback}</div>}

export default function UserProfile(){
 const{id}=useParams(),router=useRouter();
 const[user,setUser]=useState(null),[authReady,setAuthReady]=useState(false),[profile,setProfile]=useState(null),[posts,setPosts]=useState([]),[connected,setConnected]=useState(false),[requestState,setRequestState]=useState(null),[following,setFollowing]=useState(false),[loading,setLoading]=useState(true),[actionLoading,setActionLoading]=useState(false),[error,setError]=useState("");
 useEffect(()=>{supabase.auth.getUser().then(({data})=>{setUser(data.user||null);setAuthReady(true)})},[]);
 useEffect(()=>{if(!authReady||!id)return;if(user?.id===id){router.replace("/profile");return}async function load(){
  setLoading(true);
  const{data:p,error:pe}=await supabase.from("profiles").select("id,full_name,username,description,avatar_url,avatar_seed").eq("id",id).maybeSingle();
  if(pe||!p){setError("We couldn't find that Thredori profile.");setLoading(false);return}
  setProfile(p);
  const[{data:pd,error:postError},{data:req},{data:follow}]=await Promise.all([
   supabase.from("posts").select("*").eq("user_id",id).order("created_at",{ascending:false}),
   user?supabase.from("connection_requests").select("id,sender_id,receiver_id,status").or(`and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`).order("created_at",{ascending:false}).limit(1):Promise.resolve({data:[]}),
   user?supabase.from("follows").select("follower_id").eq("follower_id",user.id).eq("following_id",id).maybeSingle():Promise.resolve({data:null})
  ]);
  setPosts(postError?[]:pd||[]);
  const r=req?.[0]||null;setRequestState(r?.status||null);setConnected(r?.status==="accepted");setFollowing(!!follow);
  setLoading(false);
 }load()},[authReady,user,id,router]);
 async function toggleFollow(){
  if(!user){router.push("/login");return}if(actionLoading)return;setActionLoading(true);
  if(following){const{error:e}=await supabase.from("follows").delete().eq("follower_id",user.id).eq("following_id",id);if(!e)setFollowing(false)}
  else{const{error:e}=await supabase.from("follows").insert({follower_id:user.id,following_id:id});if(!e)setFollowing(true)}
  setActionLoading(false);
 }
 async function connect(){
  if(!user){router.push("/login");return}if(actionLoading||requestState==="pending")return;setActionLoading(true);
  const{data,error:e}=await supabase.from("connection_requests").insert({sender_id:user.id,receiver_id:id}).select("id,sender_id,receiver_id,status").single();
  if(!e)setRequestState(data?.status||"pending");setActionLoading(false);
 }
 if(!authReady||loading)return <main className="page"><p className="status">Loading profile...</p></main>;
 if(error)return <main className="page"><section className="empty"><p>{error}</p><Link href="/">Back to Thredori</Link></section></main>;
 const displayName=profile.full_name?.trim()||profile.username?.trim()||"Thredori member";
 return <main className="page"><section className="shell page-rise">
  <div className="topbar"><Link href="/" className="wordmark">thredori</Link><Link href="/" className="back">← Explore</Link></div>
  <header className="profile-header"><div className="identity"><Avatar profile={profile}/><div><p className="eyebrow">THREDORI MEMBER</p><h1>{displayName}</h1>{profile.username&&<p className="username">@{profile.username}</p>}{profile.description&&<p className="subtitle">{profile.description}</p>}</div></div>
   {user?.id!==id&&<div className="actions"><button className={following?"follow-button following":"follow-button"} onClick={toggleFollow} disabled={actionLoading}>{actionLoading?"Please wait...":following?"✓ Following":"+ Follow"}</button>{connected?<Link href={`/messages?user=${profile.id}`} className="message-button">Message</Link>:requestState==="pending"?<span className="pending-badge">Connection request sent</span>:<button className="connect-button" onClick={connect} disabled={actionLoading}>Connect to message</button>}</div>}
  </header>
  <div className="section-heading">Posts shared <span>{posts.length}</span></div>
  {posts.length===0?<p className="status">No posts shared yet.</p>:<div className="grid">{posts.map(post=>{const media=Array.isArray(post.media_urls)&&post.media_urls.length?post.media_urls[0]:post.image_url;return <Link href={`/post/${post.id}`} key={post.id} className="card"><div className="card-image" style={{backgroundImage:media?`url("${media}")`:undefined,backgroundColor:media?undefined:"#e7dff0"}}/><div className="card-body"><div className="card-name">{post.brand_name}</div>{post.note&&<div className="card-note">{post.note}</div>}<span className="card-category">{post.category}</span></div></Link>})}</div>}
 </section><style jsx>{`
 .page{min-height:100vh;padding:28px 28px 80px;background:var(--blush)}.shell{width:min(1100px,100%);margin:0 auto}.topbar{display:flex;align-items:center;justify-content:space-between;padding-bottom:15px;border-bottom:1px solid var(--cotton-line)}.wordmark{font:italic 20px/1 var(--font-voice);color:var(--ink)}.back{font:600 12px var(--font-sans);color:var(--muted)}.profile-header{display:flex;align-items:center;justify-content:space-between;gap:25px;padding:30px 0 32px}.identity{display:flex;align-items:center;gap:16px}.avatar{border-radius:50%;object-fit:cover;flex:0 0 auto;border:1px solid var(--cotton-line);box-shadow:var(--shadow-soft)}.avatar-fallback{display:grid;place-items:center;background:var(--blush-soft);font-size:38px}.eyebrow{margin:0 0 6px;font:700 10px var(--font-sans);letter-spacing:.15em;color:var(--madder)}h1{margin:0;font:600 31px/1.1 var(--font-voice);color:var(--ink)}.username{margin:5px 0 0;font:600 13px var(--font-sans);color:var(--indigo)}.subtitle{margin:7px 0 0;max-width:500px;font:13px/1.5 var(--font-sans);color:var(--muted)}.actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.follow-button,.connect-button,.message-button{border:1px solid var(--indigo);border-radius:22px;padding:10px 16px;background:var(--indigo);color:var(--indigo-text);font:600 12px var(--font-sans);text-decoration:none;cursor:pointer}.follow-button.following{background:transparent;color:var(--indigo)}.connect-button{background:transparent;color:var(--indigo)}.message-button{background:var(--indigo);color:var(--indigo-text)}.pending-badge{padding:9px 13px;border-radius:20px;background:var(--blush-soft);color:var(--muted);font:600 11px var(--font-sans)}.section-heading{display:flex;gap:7px;align-items:center;margin:5px 0 15px;font:600 14px var(--font-sans);color:var(--ink)}.section-heading span{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:50%;background:var(--blush-deep);font-size:11px}.status{color:var(--muted);font:13px var(--font-sans)}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px}.card{overflow:hidden;background:var(--cotton);border:1px solid rgba(234,216,213,.72);border-radius:14px;box-shadow:var(--shadow-soft);transition:transform 180ms ease,box-shadow 180ms ease}.card:hover{transform:translateY(-3px);box-shadow:var(--shadow-lift)}.card-image{height:220px;background-size:contain;background-position:center;background-repeat:no-repeat;background-color:#eee9f5}.card-body{padding:11px 12px}.card-name{font:16px var(--font-voice);color:var(--ink)}.card-note{margin-top:3px;font:12px/1.4 var(--font-sans);color:var(--muted)}.card-category{display:inline-block;margin-top:7px;font:10px var(--font-sans);color:var(--indigo)}.empty{width:min(520px,calc(100% - 40px));margin:120px auto;text-align:center;color:var(--muted);font:14px var(--font-sans)}.empty a{color:var(--ink);font-weight:600}@media(max-width:620px){.page{padding:20px 16px 90px}.profile-header{align-items:flex-start;flex-direction:column}.actions{width:100%}.actions>*{flex:1;text-align:center}}
 `}</style></main>;
}
