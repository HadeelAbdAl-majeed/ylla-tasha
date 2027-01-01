import api from "./api";
export async function readGuideData(path, params, signal) {
    const {data}=await api.get("/api/"+path,{params,signal});
    if(data?.success!==true) throw new Error("Invalid guide response");
    return data.data;
}
export async function writeGuideData(path, method, payload) {
    await api.get("/sanctum/csrf-cookie");
    const {data}=await api[method]("/api/"+path,payload);
    if(data?.success!==true) throw new Error("Invalid guide response");
    return data.data;
}
