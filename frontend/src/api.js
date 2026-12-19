export const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const getToken = () => sessionStorage.getItem("token");
export const setToken = (t) => sessionStorage.setItem("token", t);
export const clearToken = () => sessionStorage.removeItem("token");

export async function api(path, { method = "GET", body, form, signal } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = new URLSearchParams(form);
  } else if (body) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${API_URL}${path}`, { method, headers, signal, body: payload });

  if (!res.ok) {
    if (res.status === 401 && token && getToken() === token) {
      clearToken();
      window.dispatchEvent(new Event("session-ended"));
    }
    let message = "Something went wrong";
    try {
      const data = await res.json();
      message = typeof data.detail === "string" ? data.detail : "Please check the details you entered";
    } catch {
      // keep the default message
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}