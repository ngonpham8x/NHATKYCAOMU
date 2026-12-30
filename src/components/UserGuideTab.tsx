import React from 'react';
import {
  BookOpen,
  Layers,
  Sparkles,
  Calculator,
  FileSpreadsheet,
  Settings as SettingsIcon,
  Eye,
  Plus,
  Calendar,
  Download,
  Database
} from 'lucide-react';
import { UserProfile } from '../lib/firebase';
import { Settings } from '../types';
import { getCyclesForMonth, getCycleDescriptionShort, getCycleDescriptionFull } from '../utils/calculations';

interface UserGuideTabProps {
  currentUser?: UserProfile;
  settings?: Settings;
  onNavigateToTab?: (tab: any) => void;
}

export const UserGuideTab: React.FC<UserGuideTabProps> = ({ settings, onNavigateToTab }) => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const monthCycles = getCyclesForMonth(currentYear, currentMonth, settings);
  const cycleDescShort = getCycleDescriptionShort(settings);
  const cycleDescFull = getCycleDescriptionFull(settings);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 p-6 sm:p-10 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start space-x-4">
            <img
              src="/logo.svg"
              alt="Sổ Tay Cạo Mủ Logo"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-2xl border-2 border-amber-300 object-contain shrink-0 bg-white p-1"
            />
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-400 text-emerald-950 font-black text-xs uppercase shadow-xs">
                <Sparkles className="w-4 h-4 text-emerald-900" />
                <span>Hướng Dẫn Sử Dụng Nhanh</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black uppercase tracking-wide">
                SỔ TAY CẠO MỦ & QUẢN LÝ THU NHẬP
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl font-medium leading-relaxed">
                Hướng dẫn 4 thao tác chính khi sử dụng: Nhập ngày cạo mới, xem chu kỳ cộng dồn, xem trước và xuất báo cáo, cùng phần cài đặt & sao lưu dữ liệu.
              </p>
            </div>
          </div>

          <div className="p-4 bg-emerald-950/80 rounded-2xl border border-emerald-600/60 shrink-0 text-center space-y-1">
            <div className="text-xs font-bold text-amber-300">Hỗ trợ kỹ thuật</div>
            <div className="text-lg font-black text-white">0822.899.357</div>
            <div className="text-[11px] text-emerald-200">Zalo / Điện thoại</div>
          </div>
        </div>
      </div>

      {/* 4 Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateToTab && onNavigateToTab('home')}
          className="text-left bg-white dark:bg-gray-800 p-5 rounded-2xl border border-emerald-100 dark:border-gray-700 shadow-xs hover:border-emerald-500 transition space-y-2 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
            <Plus className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">1. Nhập Ngày Cạo</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Nhập kg mủ nước, độ TSC, mủ chén, mủ tạp và tự động tính tiền.</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToTab && onNavigateToTab('cycle10')}
          className="text-left bg-white dark:bg-gray-800 p-5 rounded-2xl border border-emerald-100 dark:border-gray-700 shadow-xs hover:border-amber-500 transition space-y-2 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">2. Xem Chu Kỳ</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Theo dõi tiền cộng dồn theo đợt và so sánh với chu kỳ trước.</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToTab && onNavigateToTab('export')}
          className="text-left bg-white dark:bg-gray-800 p-5 rounded-2xl border border-emerald-100 dark:border-gray-700 shadow-xs hover:border-blue-500 transition space-y-2 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">3. Xuất Báo Cáo</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Xem trước bảng số liệu rồi tải PDF, Excel, in hoặc gửi Zalo.</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToTab && onNavigateToTab('settings')}
          className="text-left bg-white dark:bg-gray-800 p-5 rounded-2xl border border-emerald-100 dark:border-gray-700 shadow-xs hover:border-teal-500 transition space-y-2 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 flex items-center justify-center font-bold">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">4. Cài Đặt</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Đổi chu kỳ, đơn giá mặc định, tên vườn và sao lưu / khôi phục dữ liệu.</p>
        </button>
      </div>

      {/* Step-by-Step Guide (4 Core Sections Only) */}
      <div className="space-y-8">
        <div className="flex items-center space-x-2 border-b border-gray-200 dark:border-gray-800 pb-3">
          <BookOpen className="w-6 h-6 text-emerald-600" />
          <h2 className="text-lg font-black uppercase text-gray-900 dark:text-white">
            HƯỚNG DẪN CHI TIẾT 4 BƯỚC SỬ DỤNG
          </h2>
        </div>

        {/* STEP 1: NHẬP NGÀY CẠO */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-0">
          <div className="md:col-span-5 bg-gradient-to-br from-emerald-950 to-teal-950 p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-emerald-800">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 w-full max-w-sm shadow-xl space-y-2.5 text-xs border border-emerald-500/30">
              <div className="text-center border-b border-gray-200 dark:border-gray-800 pb-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-black text-[11px] uppercase">
                  Biểu Mẫu Nhập Ngày Cạo Mới
                </span>
              </div>

              <div className="space-y-2 text-gray-800 dark:text-gray-200">
                <div className="bg-emerald-50 dark:bg-emerald-950 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <div className="font-bold text-[11px] text-emerald-800 dark:text-emerald-300 mb-1 flex items-center space-x-1">
                    <Calculator className="w-3.5 h-3.5" />
                    <span>MỦ NƯỚC (Tính theo độ):</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <div>Số ký: <strong className="text-emerald-700 dark:text-emerald-300">29 kg</strong></div>
                    <div>Độ: <strong className="text-emerald-700 dark:text-emerald-300">34°</strong></div>
                    <div>Giá: <strong>565 đ</strong></div>
                  </div>
                  <div className="text-right font-black text-emerald-700 dark:text-emerald-400 mt-1">
                    = 557.090 đ
                  </div>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800">
                  <div className="font-bold text-[11px] text-amber-800 dark:text-amber-300 mb-1">
                    MỦ CHÉN & MỦ TẠP:
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div>Khối lượng: <strong className="text-amber-700 dark:text-amber-300">5 kg</strong></div>
                    <div>Đơn giá: <strong>29.000 đ/kg</strong></div>
                  </div>
                  <div className="text-right font-black text-amber-700 dark:text-amber-400 mt-1">
                    = 145.000 đ
                  </div>
                </div>

                <div className="bg-emerald-800 text-amber-300 p-2 rounded-xl text-center font-black text-xs shadow-xs">
                  TỔNG NGÀY = 702.090 đ
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="px-3 py-1 bg-emerald-800 text-amber-300 font-black text-xs rounded-full">
                BƯỚC 1
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                Cách Nhập Ngày Cạo Mới
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                Tại màn hình <strong>Trang chủ</strong> hoặc mục <strong>Nhật ký cạo</strong>, nhấn nút <strong>"+ Nhập Ngày Cạo Mới"</strong>. Chọn ngày cạo, giờ cạo và nhập số ký <strong>Mủ nước</strong>, <strong>Độ mủ</strong>, <strong>Giá độ</strong> (cùng <strong>Mủ chén / Mủ tạp</strong> nếu có) rồi bấm <strong>Lưu</strong>.
              </p>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
              <div className="font-black text-emerald-900 dark:text-emerald-300 uppercase text-[11px]">
                Lưu ý khi nhập:
              </div>
              <ul className="space-y-1">
                <li>• Danh sách <strong>Tên vườn / Thợ cạo</strong> mặc định để trống — khi cần phân lô riêng mới bấm <strong>"+ Thêm tên mới"</strong>.</li>
                <li>• Nếu ngày nào chưa đo độ mủ, bạn vẫn có thể lưu số ký trước rồi bấm nút <strong>Sửa</strong> để bổ sung độ sau.</li>
                <li>• Có thể vào mục <strong>Chu kỳ</strong> ở thanh menu trái để bấm chọn trực tiếp từng ngày trong đợt và nhập nhanh.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* STEP 2: XEM CHU KỲ */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-0">
          <div className="md:col-span-5 bg-gradient-to-br from-emerald-900 to-teal-900 p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-emerald-800">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 w-full max-w-sm shadow-xl space-y-2.5 text-xs border border-amber-400/50">
              <div className="font-black text-emerald-800 dark:text-emerald-300 text-xs border-b border-gray-200 dark:border-gray-800 pb-1.5 flex justify-between items-center gap-2">
                <span className="flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>CHU KỲ & CỘNG DỒN</span>
                </span>
                <span className="text-[10px] bg-amber-400 text-emerald-950 font-bold px-2 py-0.5 rounded">{cycleDescShort}</span>
              </div>

              <div className="space-y-1.5 text-[11px]">
                {monthCycles.map((c, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 bg-emerald-50 dark:bg-emerald-950 rounded-lg text-gray-800 dark:text-gray-200">
                    <span><strong>{c.label}</strong></span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">Cộng dồn tự động</span>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-amber-400 text-emerald-950 rounded-xl text-center font-black text-xs shadow-xs">
                Tự tích lũy theo đợt & bắt đầu lại khi sang đợt mới
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="px-3 py-1 bg-emerald-800 text-amber-300 font-black text-xs rounded-full">
                BƯỚC 2
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                Cách Xem Chu Kỳ & Cộng Dồn
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                Hệ thống hiện tại chia chu kỳ theo cấu hình: <strong>{cycleDescFull}</strong>. Tiền từng ngày cạo trong cùng đợt được tự động tích lũy vào cột <strong>Cộng dồn</strong>.
              </p>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
              <div className="font-black text-emerald-900 dark:text-emerald-300 uppercase text-[11px]">
                Các nơi xem nhanh số liệu chu kỳ:
              </div>
              <ul className="space-y-1">
                <li>• <strong>Trang chủ:</strong> Hàng 6 thẻ tổng hợp (Hôm nay, Chu kỳ này, <strong>Chu kỳ trước</strong>, Tháng, Năm, Số ngày cạo) kèm mức tăng/giảm so với đợt trước. Nhấn vào từng thẻ để xem chi tiết ngày cạo.</li>
                <li>• <strong>Tab Chu kỳ & Lưu chu kỳ:</strong> Chọn Tháng / Năm / Đợt để xem chi tiết từng đợt hoặc đối chiếu lại các đợt trước.</li>
                <li>• <strong>Tab Thống kê & Tổng kết năm:</strong> Xem biểu đồ doanh thu và tổng hợp sản lượng cả năm.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* STEP 3: XUẤT BÁO CÁO */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-0">
          <div className="md:col-span-5 bg-gradient-to-br from-emerald-950 to-teal-950 p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-emerald-800">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 w-full max-w-sm shadow-xl space-y-2.5 text-xs border border-blue-400/40">
              <div className="font-black text-emerald-800 dark:text-emerald-300 border-b border-gray-200 dark:border-gray-800 pb-1.5 text-center flex items-center justify-center space-x-1.5">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>XEM TRƯỚC & XUẤT BÁO CÁO</span>
              </div>

              <div className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-[11px] text-center text-gray-800 dark:text-gray-200 space-y-0.5">
                <div className="font-extrabold">Bước lọc: Tháng → Đợt / Chu kỳ → Năm</div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400">Hiển thị bảng xem trước trực tiếp + nút Phóng to</div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
                <div className="p-2 bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 rounded-xl font-extrabold border border-red-200 dark:border-red-800 flex items-center justify-center space-x-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải PDF / In</span>
                </div>
                <div className="p-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 rounded-xl font-extrabold border border-emerald-300 dark:border-emerald-800 flex items-center justify-center space-x-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Excel</span>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="px-3 py-1 bg-emerald-800 text-amber-300 font-black text-xs rounded-full">
                BƯỚC 3
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                Cách Xem Trước & Xuất Báo Cáo
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                Vào mục <strong>Xuất báo cáo</strong>, chọn <strong>Tháng</strong>, <strong>Đợt / Chu kỳ</strong> và <strong>Năm</strong> cần xuất. Hệ thống sẽ hiển thị ngay <strong>Bảng xem trước</strong> đúng theo dữ liệu đã lọc để bạn kiểm tra lại trước khi tải file.
              </p>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
              <div className="font-black text-emerald-900 dark:text-emerald-300 uppercase text-[11px]">
                Các hình thức xuất:
              </div>
              <ul className="space-y-1">
                <li>• Bấm <strong>Phóng to</strong> ở khung xem trước nếu muốn kiểm tra bảng cỡ lớn và tải ngay trong cửa sổ xem trước.</li>
                <li>• Chọn <strong>Tải File PDF</strong>, <strong>Tải File Word</strong>, <strong>Tải File Excel</strong>, <strong>In Báo Cáo</strong> hoặc <strong>Gửi Báo Cáo Zalo / Messenger</strong>.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* STEP 4: CÀI ĐẶT & SAO LƯU */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-0">
          <div className="md:col-span-5 bg-gradient-to-br from-emerald-900 to-teal-900 p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-emerald-800">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 w-full max-w-sm shadow-xl space-y-2.5 text-xs border border-teal-400/40">
              <div className="font-black text-emerald-800 dark:text-emerald-300 border-b border-gray-200 dark:border-gray-800 pb-1.5 text-center flex items-center justify-center space-x-1.5">
                <SettingsIcon className="w-4 h-4 text-emerald-600" />
                <span>CÀI ĐẶT & SAO LƯU DỮ LIỆU</span>
              </div>

              <div className="space-y-1.5 text-[11px] text-gray-800 dark:text-gray-200">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 rounded-xl border border-emerald-200 dark:border-emerald-800 flex justify-between">
                  <span className="font-bold">Chu kỳ nhận tiền</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-bold">10 / 15 / 30 ngày</span>
                </div>
                <div className="p-2 bg-amber-50 dark:bg-amber-950 rounded-xl border border-amber-200 dark:border-amber-800 flex justify-between">
                  <span className="font-bold">Đơn giá & Tên vườn</span>
                  <span className="text-amber-800 dark:text-amber-300 font-bold">Tùy chỉnh theo vườn</span>
                </div>
                <div className="p-2 bg-teal-50 dark:bg-teal-950 rounded-xl border border-teal-200 dark:border-teal-800 flex items-center justify-between">
                  <span className="font-bold flex items-center space-x-1">
                    <Database className="w-3.5 h-3.5 text-teal-600" />
                    <span>Sao lưu / Khôi phục JSON</span>
                  </span>
                  <span className="text-teal-700 dark:text-teal-300 font-bold">Có thông báo</span>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="px-3 py-1 bg-emerald-800 text-amber-300 font-black text-xs rounded-full">
                BƯỚC 4
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                Cách Cài Đặt & Sao Lưu Dữ Liệu
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                Vào mục <strong>Cài đặt</strong> để tùy chỉnh ứng dụng phù hợp với vườn của bạn: đổi <strong>Chu kỳ nhận tiền</strong> (10 ngày, 15 ngày, cả tháng hoặc tùy chỉnh số ngày), cập nhật <strong>Đơn giá mặc định</strong>, quản lý danh sách <strong>Tên vườn / Thợ cạo</strong> và đổi giao diện Sáng / Tối.
              </p>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/60 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
              <div className="font-black text-emerald-900 dark:text-emerald-300 uppercase text-[11px]">
                Sao lưu & Cài đặt ra màn hình chính:
              </div>
              <ul className="space-y-1">
                <li>• Dùng <strong>Sao lưu dữ liệu ra file JSON</strong> hoặc <strong>Khôi phục dữ liệu từ file JSON</strong> để dự phòng; hệ thống sẽ báo thành công ngay sau khi hoàn tất.</li>
                <li>• Trên điện thoại, bạn có thể bấm <strong>Thêm vào Màn hình chính</strong> (Safari trên iPhone hoặc Chrome trên Android) để mở ứng dụng nhanh với biểu tượng Logo.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
