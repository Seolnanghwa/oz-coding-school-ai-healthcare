/** 가입 1/2 에서 적은 값을 2/2 약관 화면까지 잠시 들고 간다(주소창에 비밀번호를 싣지 않으려고 메모리에만 둔다) */
export type SignupDraft = { email: string; password: string; nickname: string; birth_year: string };
let draft: SignupDraft | null = null;
export const setDraft = (d: SignupDraft | null) => { draft = d; };
export const getDraft = () => draft;
