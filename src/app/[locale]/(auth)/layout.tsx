import Image from "next/image";

const languages = ["TH", "EN"];
const current = "TH";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <main className="flex flex-1 bg-page">
            <div className="bg-burgundy w-2/5 p-12 hidden lg:flex flex-col items-center gap-15">
                <Image
                    src="/ENGi Lettermark-EN-White.png"
                    alt="โลโก้สำนักวิชาวิศวกรรมศาสตร์"
                    width={400}
                    height={94}
                    className="w-full max-w-100 h-auto"
                />
                <div className="w-full max-w-90 aspect-[3/4] bg-white rounded-2xl flex flex-col items-center justify-center border-3 border-zinc-400">
                    <Image
                        src="/Burgundy Polo Shirt Front and Back.png"
                        alt="เสื้อ"
                        width={360}
                        height={480}
                        className="w-full h-full rounded-2xl"
                    />
                </div>
            </div>
            <div className="flex flex-1 flex-col px-5 py-6">
                <div className="flex justify-end">
                    <div className="flex p-[3px] gap-[2px] rounded-full bg-[#F3EEEC]">
                        {languages.map((lang) => (
                            <button type="button" key={lang} className={`px-3 py-1 rounded-full text-[13px] font-semibold cursor-pointer ${lang === current ? "bg-burgundy text-white" : "text-secondary"}`}>
                                {lang}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex flex-1 items-center justify-center py-8">
                    {children}
                </div>
            </div>
        </main>);
}
