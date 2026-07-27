import { useEffect } from 'react'
import api from '../utils/axios'
import { useDispatch } from 'react-redux'
import { setUserData, authFailed } from '../redux/user.slice'

function useCurrentUser() {
    const dispatch = useDispatch()

    useEffect(() => {
        const token = localStorage.getItem("nexus_token");
        if (!token) {
            dispatch(authFailed("not_authenticated"));
            return;
        }

        const get = async () => {
            try {
                const { data } = await api.get("/api/me")
                dispatch(setUserData(data.user))
            } catch (error) {
                localStorage.removeItem("nexus_token");
                const status = error?.response?.status
                dispatch(authFailed(status === 401 ? "not_authenticated" : "network_error"))
            }
        }
        get()
    }, [dispatch])
}

export default useCurrentUser
