// Простые компоненты без локализации для быстрого запуска

export function WinnersSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            الفائزون الأخيرون
          </h2>
          <p className="text-lg text-gray-600">أشخاص حقيقيون، جوائز حقيقية، أحلام تحققت</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 text-center p-6">
            <h3 className="font-semibold text-lg text-gray-800 mb-2">أحمد ك.</h3>
            <p className="text-amber-600 font-semibold text-xl mb-2">فائز بـ Mercedes S-Class 2025</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 text-center p-6">
            <h3 className="font-semibold text-lg text-gray-800 mb-2">سارة م.</h3>
            <p className="text-amber-600 font-semibold text-xl mb-2">فائزة بـ BMW X5</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 text-center p-6">
            <h3 className="font-semibold text-lg text-gray-800 mb-2">عمر ر.</h3>
            <p className="text-amber-600 font-semibold text-xl mb-2">فائز بشقة في عبدون</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CompetitionsSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            المسابقات الحالية
          </h2>
          <p className="text-lg text-gray-600">اختر جائزة أحلامك وابدأ رحلتك نحو الفوز</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
            <div className="relative mb-6 overflow-hidden rounded-t-lg">
              <img
                src="https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=250&fit=crop"
                alt="Mercedes AMG GT"
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                ساخن
              </div>
            </div>
            <div className="p-6">
              <h3 className="font-semibold text-xl text-gray-800 mb-2">Mercedes-Benz AMG GT</h3>
              <p className="text-gray-600 mb-4">اربح هذه السيارة الرياضية الفاخرة المذهلة</p>
              <div className="flex justify-between items-center mb-4">
                <span className="text-amber-600 font-semibold">الاحتمالات: 1 في 5,000</span>
                <span className="text-gray-500 text-sm">847 تذكرة متبقية</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold text-gray-800">25 دينار/تذكرة</span>
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors">اشتر الآن</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
            <div className="relative mb-6 overflow-hidden rounded-t-lg">
              <img
                src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&h=250&fit=crop"
                alt="فيلا فاخرة"
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                جديد
              </div>
            </div>
            <div className="p-6">
              <h3 className="font-semibold text-xl text-gray-800 mb-2">فيلا فاخرة في عمان</h3>
              <p className="text-gray-600 mb-4">فيلا جميلة من 4 غرف نوم في موقع مميز</p>
              <div className="flex justify-between items-center mb-4">
                <span className="text-amber-600 font-semibold">الاحتمالات: 1 في 10,000</span>
                <span className="text-gray-500 text-sm">2,341 تذكرة متبقية</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold text-gray-800">50 دينار/تذكرة</span>
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors">اشتر الآن</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
            <div className="relative mb-6 overflow-hidden rounded-t-lg">
              <img
                src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=250&fit=crop"
                alt="BMW X7"
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                ينتهي قريباً
              </div>
            </div>
            <div className="p-6">
              <h3 className="font-semibold text-xl text-gray-800 mb-2">BMW X7 2025</h3>
              <p className="text-gray-600 mb-4">سيارة دفع رباعي فاخرة مع ميزات مميزة وراحة</p>
              <div className="flex justify-between items-center mb-4">
                <span className="text-amber-600 font-semibold">الاحتمالات: 1 في 2,500</span>
                <span className="text-gray-500 text-sm">156 تذكرة متبقية</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold text-gray-800">15 دينار/تذكرة</span>
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors">اشتر الآن</button>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-12">
          <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-4 px-8 rounded-lg transition-colors duration-200 text-lg">
            عرض جميع المسابقات
          </button>
        </div>
      </div>
    </section>
  );
}

export function ActivitySection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            النشاط المباشر
          </h2>
          <p className="text-lg text-gray-600">شاهد ما يحدث الآن على منصتنا</p>
        </div>
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-50 rounded-lg p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm">
                <span className="text-gray-800">شخص ما من <strong>عمان</strong> اشترى للتو 3 تذاكر لـ Mercedes-Benz AMG GT</span>
                <span className="text-gray-500 text-sm">منذ دقيقتين</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm">
                <span className="text-gray-800"><strong>ليلى ك.</strong> فازت بـ Toyota Camry 2025 في السحب اليومي!</span>
                <span className="text-gray-500 text-sm">منذ 5 دقائق</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TrustSection() {
  return (
    <section className="py-16 bg-gray-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            لماذا تثق في مركز الفرص الأردني؟
          </h2>
          <p className="text-lg text-gray-300">أمانك وثقتك هما أولويتنا القصوى</p>
        </div>
        <div className="grid md:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🛡️</span>
            </div>
            <h3 className="font-semibold text-lg mb-2">مرخص ومنظم</h3>
            <p className="text-gray-300 text-sm">مرخص بالكامل من هيئة الألعاب الأردنية</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">💳</span>
            </div>
            <h3 className="font-semibold text-lg mb-2">مدفوعات آمنة</h3>
            <p className="text-gray-300 text-sm">تشفير SSL 256 بت لجميع المعاملات</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">✅</span>
            </div>
            <h3 className="font-semibold text-lg mb-2">فائزون موثقون</h3>
            <p className="text-gray-300 text-sm">1,247+ فائز موثق مع جوائز موثقة</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🎧</span>
            </div>
            <h3 className="font-semibold text-lg mb-2">دعم 24/7</h3>
            <p className="text-gray-300 text-sm">دعم العملاء على مدار الساعة</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mb-4">
            <span className="text-2xl">🎯</span>
            <span className="font-bold text-xl">مركز الفرص الأردني</span>
          </div>
          <p className="text-gray-300 text-sm mb-4">أحلامك في متناول يدك. مرخص وآمن وموثوق من قبل آلاف الفائزين في جميع أنحاء الأردن.</p>
          <p className="text-gray-400 text-sm">
            © 2025 مركز الفرص الأردني. جميع الحقوق محفوظة. مرخص ومنظم من قبل سلطة وزارة التجارة والمالية الأردنية.
          </p>
        </div>
      </div>
    </footer>
  );
}
