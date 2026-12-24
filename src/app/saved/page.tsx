import {Saved} from '../winter'
export const metadata={title:"내 기기 저장함",description:"저장한 외출을 오늘 기온으로 다시 계산합니다."}
export default function Page(){return <><h1>내 기기 저장함</h1><p>이 브라우저에서 오늘 기온으로 다시 확인하세요.</p><Saved/></>}