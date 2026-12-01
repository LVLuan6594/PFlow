"use client";
import {useCallback,useEffect,useState} from "react";
export function useData<T>(resource:string){
 const [data,setData]=useState<T[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const reload=useCallback(async()=>{setLoading(true);try{const r=await fetch(`/api/v1/${resource}`,{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error);setData(j.data||[]);setError("")}catch(e:any){setError(e.message)}finally{setLoading(false)}},[resource]);
 useEffect(()=>{reload()},[reload]);
 return {data,setData,loading,error,reload};
}
