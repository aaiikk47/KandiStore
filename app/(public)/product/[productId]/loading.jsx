export default function ProductLoading() {
    return (
        <div className="mx-4 sm:mx-6 animate-pulse">
            <div className="max-w-7xl mx-auto py-8">
                <div className="h-4 w-48 bg-slate-200 rounded mb-6" />
                <div className="flex max-lg:flex-col gap-8 lg:gap-12">
                    <div className="lg:w-[48%] h-[320px] sm:h-[420px] bg-slate-100 rounded-2xl" />
                    <div className="flex-1 space-y-4">
                        <div className="h-6 w-32 bg-slate-200 rounded" />
                        <div className="h-8 w-3/4 bg-slate-200 rounded" />
                        <div className="h-8 w-40 bg-slate-200 rounded" />
                        <div className="h-12 w-full bg-slate-200 rounded-xl mt-6" />
                    </div>
                </div>
            </div>
        </div>
    );
}
