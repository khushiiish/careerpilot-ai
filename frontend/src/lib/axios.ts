import axios from "axios";
import { useAuthStore } from "../store/authStore";

const api=axios.create({
    baseURL:"/api",
    withCredentials:true,
    headers:{
        "Content-Type":"application/json"
    }
})

api.interceptors.request.use((config)=>{
    const token=useAuthStore.getState().accessToken;
    if(token){
        config.headers.Authorization=`Bearer ${token}`
    }
    return config
})

api.interceptors.response.use((response)=> response,
(error)=>{
    const token = useAuthStore.getState().accessToken;
    if (error.response?.status === 401 && token &&
        error.config?.headers.get("Authorization") === `Bearer ${token}`) {
        useAuthStore.getState().clearAuth()
    }
    return Promise.reject(error)
}
);

export default api;
