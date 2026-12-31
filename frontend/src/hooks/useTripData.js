import { useEffect, useState } from "react";
import { getSearchOptions } from "../services/discoveryService";
import { loadTrip, loadTrips } from "../services/tripsService";
export default function useTripData(kind, { id, customer=false, page=1, filters={} }={}) {
    const filterKey=JSON.stringify(filters);
    const key=JSON.stringify([kind,id,customer,page,filterKey]);
    const [state,setState]=useState({key:"",status:"loading",data:null});
    const [version,setVersion]=useState(0);
    useEffect(()=>{
        const controller=new AbortController();
        const promise=kind==="options"?getSearchOptions(controller.signal):kind==="detail"?loadTrip(id,customer,controller.signal):
            loadTrips(kind,{id,page,filters:JSON.parse(filterKey)},controller.signal);
        promise.then(data=>{if(!controller.signal.aborted)setState({key,status:"ready",data});}).catch(error=>{
            if(!controller.signal.aborted)setState({key,status:error?.response?.status===404?"missing":"error",data:null});
        });
        return ()=>controller.abort();
    },[kind,id,customer,page,filterKey,key,version]);
    function refresh(){setState({key,status:"loading",data:null});setVersion(v=>v+1);}
    return {...(state.key===key?state:{key,status:"loading",data:null}),refresh};
}
