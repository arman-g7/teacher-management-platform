import { SecureSection } from '@/components/secure-section';
type Props = {params:Promise<{detail?:string[]}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function Page({params,searchParams}:Props) {
  return <SecureSection section="settings" detail={(await params).detail ?? []} searchParams={searchParams}/>;
}
