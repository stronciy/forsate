'use client';

import { useCompetitions } from '@/hooks/useCompetitions';
import { getImageUrl } from '@/lib/api';

export function CompetitionsFromAPI() {
  const { competitions, loading, error } = useCompetitions();

  if (loading) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
              المسابقات الحالية
            </h2>
            <p className="text-lg text-gray-600">جاري تحميل المسابقات...</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 animate-pulse">
                <div className="h-48 bg-gray-200 rounded-t-xl mb-6"></div>
                <div className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
              المسابقات الحالية
            </h2>
            <p className="text-lg text-red-600">خطأ في تحميل المسابقات: {error}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            المسابقات الحالية
          </h2>
          <p className="text-lg text-gray-600">اختر جائزة أحلامك وابدأ رحلتك نحو الفوز</p>
          <p className="text-sm text-green-600 mt-2">
            ✅ تم تحميل {competitions.length} مسابقة من قاعدة البيانات
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {competitions.map((competition) => (
            <div key={competition.id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="relative mb-6 overflow-hidden rounded-t-lg">
                <img 
                  src={competition.prizeImages?.images ? getImageUrl(competition.prizeImages.images) : 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=250&fit=crop'} 
                  alt={String(competition.title_ar || competition.title || '')} 
                  className="w-full h-48 object-cover" 
                />
                <div className="absolute top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                  {competition.status === 'active' ? 'نشط' : competition.status}
                </div>
                {competition.daysRemaining && competition.daysRemaining <= 10 && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                    {competition.daysRemaining} أيام متبقية
                  </div>
                )}
              </div>
              
              <div className="p-6">
                <h3 className="font-semibold text-xl text-gray-800 mb-2">
                  {String(competition.title_ar || competition.title || '')}
                </h3>
                <p className="text-gray-600 mb-4">
                  {String(competition.description_ar || competition.description || '')}
                </p>
                
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-500">التقدم</span>
                    <span className="text-sm text-gray-500">
                      {competition.sold_tickets}/{competition.total_tickets}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${competition.completionPercentage || 0}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {competition.completionPercentage || 0}% مكتمل
                  </p>
                </div>
                
                <div className="flex justify-between items-center mb-4">
                  <div className="inline-block bg-gray-50 px-3 py-1 rounded-md shadow-sm border border-gray-100">
                    <span className="text-sm font-bold font-mono tracking-wider text-red-600">
                      قيمة الجائزة: {competition.prize_value.toLocaleString()} دينار
                    </span>
                  </div>
                  <span className="text-gray-500 text-sm">
                    {(competition.total_tickets - competition.sold_tickets)} تذكرة متبقية
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-gray-800">
                    {competition.ticket_price} دينار/تذكرة
                  </span>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors">
                    اشتر الآن
                  </button>
                </div>
                

              </div>
            </div>
          ))}
        </div>
        
        {competitions.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">لا توجد مسابقات نشطة حالياً</p>
          </div>
        )}
        
        <div className="text-center mt-12">
          <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-4 px-8 rounded-lg transition-colors duration-200 text-lg">
            عرض جميع المسابقات
          </button>
        </div>
      </div>
    </section>
  );
}
