import { DetailPage, contentMetadata } from '@/components/site/library';
type Props = {params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props) { return contentMetadata('question-bank',(await params).slug); }
export default async function Page({params}:Props) { return <DetailPage collection="question-bank" slug={(await params).slug}/>; }
