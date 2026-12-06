import { LibraryPage, collectionMetadata } from '@/components/site/library';
import type { Search } from '@/lib/site/data';
type Props = {searchParams:Promise<Search>};
export function generateMetadata({searchParams}:Props) { return collectionMetadata('question-bank',searchParams); }
export default async function Page({searchParams}:Props) { return <LibraryPage collection="question-bank" query={await searchParams}/>; }
