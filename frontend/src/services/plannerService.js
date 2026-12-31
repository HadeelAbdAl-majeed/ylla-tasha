import api from "./api";
export async function planner(action,{id,page,payload,signal}={}){
    const base="/api/customer/plans";
    if(!["list","generate"].includes(action)&&!/^[1-9]\d*$/.test(String(id)))throw new Error("Invalid plan");
    const url=base+"/"+id;
    if(["generate","save","remove"].includes(action))await api.get("/sanctum/csrf-cookie");
    const {data}=await (action==="list"?api.get(base,{params:{page},signal}):
        action==="generate"?api.post(base,payload,{timeout:60000}):action==="save"?api.patch(url+"/save",payload):
        action==="remove"?api.delete(url):api.get(url));
    if(data?.success!==true)throw new Error("Invalid planner response");
    return data.data;
}
