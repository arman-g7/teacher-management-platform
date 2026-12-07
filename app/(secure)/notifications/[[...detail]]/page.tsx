import { SecureSection } from '@/components/secure-section';
type Props = {params:Promise<{detail?:string[]}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function Page({params,searchParams}:Props) {
  return <SecureSection section="notifications" detail={(await params).detail ?? []} searchParams={searchParams}/>;
}
