export const ADMIN_LOGIN_PATH = "/reserva-sjb";
export const ADMIN_NEW_SONG_PATH = "/reserva-sjb/archivo";
export const ADMIN_NEW_SONG_FORM_PATH = "/reserva-sjb/archivo/nueva";

export function getAdminEditSongPath(slug: string) {
  return `${ADMIN_NEW_SONG_PATH}/${encodeURIComponent(slug)}`;
}
