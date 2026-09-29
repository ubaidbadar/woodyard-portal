import { useEffect } from "react";
import { useAuth } from "../context/auth";
import api from "../config/api";
import { useNavigate } from "react-router-dom";
import { toast } from "../components/shared/toast";

export default function Listener() {
    const auth = useAuth();
    const navigate = useNavigate();
    useEffect(() => {
        if (auth.isAuthenticated) {
            const searchParams = new URLSearchParams(window.location.search);
            if (searchParams.get('linked')) {
                api.get('/auth/me').then(res => {
                    auth.setAuth({ providers: res.data.data.user.providers })
                    const url = new URL(window.location.href);
                    url.searchParams.delete('linked');
                    setTimeout(() => {
                        navigate(url.pathname, { replace: true });
                    }, 100);
                })
            }

            const linkError = searchParams.get('link_error');
            if (linkError) {
                toast.error(linkError);
                const url = new URL(window.location.href);
                url.searchParams.delete('link_error');
                url.searchParams.delete('platform');
                navigate(url.pathname + url.search, { replace: true });
            }
        }
    }, [])
    return null;
}