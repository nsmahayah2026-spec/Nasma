import React, { useState } from 'react';
import { Plus, Send, CheckCircle2, Clock, MessageSquare, Info } from 'lucide-react';
import { AppPublicConfig, SupportRequest, SupportStatus } from '../types/nesma';

interface SupportCommunityViewProps {
  requests: SupportRequest[];
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  isStaff?: boolean;
  publicConfig?: AppPublicConfig;
  selectedRequestId: string | null;
  onSelectRequest: (id: string) => void;
  onSendReply: (requestId: string, message: string) => void;
  onChangeStatus: (requestId: string, status: SupportStatus) => void;
  onOpenNewModal: () => void;
}

const STATUS_LABELS: Record<string, { label: string; style: string }> = {
  new: {
    label: 'جديد',
    style: 'text-[#8C4A32] dark:text-amber-300',
  },
  received: {
    label: 'تم الاستلام',
    style: 'text-[#5A5448] dark:text-stone-300',
  },
  under_review: {
    label: 'قيد المراجعة',
    style: 'text-[#3F6174] dark:text-sky-300',
  },
  contacted: {
    label: 'تم التواصل',
    style: 'text-[#355C4A] dark:text-[#A5C3B0]',
  },
  referred: {
    label: 'تمت الإحالة',
    style: 'text-[#6A4C70] dark:text-purple-300',
  },
  closed: {
    label: 'مغلق',
    style: 'text-[#7D8C84] dark:text-slate-400',
  },
  resolved: {
    label: 'مغلق',
    style: 'text-[#7D8C84] dark:text-slate-400',
  },
};

const MVP_STATUS_ORDER: SupportStatus[] = [
  'new',
  'received',
  'under_review',
  'contacted',
  'referred',
  'closed',
];

export const SupportCommunityView: React.FC<SupportCommunityViewProps> = ({
  requests,
  currentUserId,
  currentUserRole,
  isStaff = false,
  publicConfig,
  selectedRequestId,
  onSelectRequest,
  onSendReply,
  onChangeStatus,
  onOpenNewModal,
}) => {
  const [replyMessage, setReplyMessage] = useState('');
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);

  const canManageAllStatuses = isStaff || (currentUserRole && currentUserRole !== 'user');
  const selectedRequest = requests.find((r) => r.id === selectedRequestId) || requests[0] || null;
  const isClosed =
    selectedRequest?.status === 'closed' || selectedRequest?.status === 'resolved';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !replyMessage.trim()) return;
    onSendReply(selectedRequest.id, replyMessage.trim());
    setReplyMessage('');
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Honest Disclaimer per PDF Section 13 */}
      <div className="rounded-2xl p-4 bg-[#E8DDCC]/50 dark:bg-[#1B2420] border border-[#D8CBB6] dark:border-[#2C3A33] flex items-start gap-3 text-xs text-[#26332D] dark:text-[#E8EDE9]">
        <Info className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0 mt-0.5" />
        <div className="space-y-1 leading-relaxed">
          <p className="font-bold">
            {publicConfig?.supportAvailabilityNote ||
              'سيتم التعامل مع طلبك وفق آلية الدعم المتاحة حالياً وسياسة الخصوصية الخاصة بنسمة الحياة.'}
          </p>
          <p className="text-[#54635C] dark:text-[#9BB0A5]">
            مش لازم تعرف تقول كل حاجة؛ ابدأ بس من اللي حاسس بيه. ملاحظة: حالة «تمت الإحالة» تُفعّل فقط عند توفر جهة أو فريق إحالة فعلي قادر على تنفيذها، والتطبيق لا يمثل خدمة طوارئ فورية.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Request Sidebar */}
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                طلبات الدعم ({requests.length})
              </h3>
              <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
                متابعة حالة الطلبات المرسلة
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewModal}
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#355C4A] text-white flex items-center justify-center gap-1.5 hover:bg-[#2A4A3B] transition-colors text-xs font-bold"
              title="طلب دعم جديد"
              aria-label="طلب دعم جديد"
            >
              <Plus className="w-4 h-4" />
              <span>جديد</span>
            </button>
          </div>

          <div className="space-y-3">
            {requests.map((req) => {
              const st = STATUS_LABELS[req.status] || STATUS_LABELS.new;
              const isSelected = selectedRequest?.id === req.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => onSelectRequest(req.id)}
                  className={`w-full text-right p-4 rounded-2xl border transition-colors space-y-2 ${
                    isSelected
                      ? 'border-[#355C4A] bg-[#8FAF9A]/15 dark:bg-[#355C4A]/30 shadow-sm'
                      : 'border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#7D8C84]">
                    <span className="font-bold text-[#26332D] dark:text-[#E8EDE9] tabular-nums">
                      {req.id}
                    </span>
                    <span className={`font-semibold text-[11px] ${st.style}`}>{st.label}</span>
                  </div>
                  <p className="text-xs text-[#26332D] dark:text-[#E8EDE9] line-clamp-2 font-medium leading-relaxed">
                    {req.message}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#7D8C84]">
                    <span>{req.userName}</span>
                    <span className="tabular-nums">{req.messages.length} ردود</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="lg:col-span-2 bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col min-h-[560px] max-h-[700px]">
          {selectedRequest ? (
            <>
              <div className="border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4 mb-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#26332D] dark:text-white flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                      <span>طلب مساعدة {selectedRequest.id}</span>
                    </h3>
                    <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                      المرسل: {selectedRequest.userName} · {selectedRequest.userContact}
                      {selectedRequest.assignedTo ? ` · المتابعة: ${selectedRequest.assignedTo}` : ''}
                    </p>
                  </div>
                </div>

                {/* Status workflow: Staff can transition all 6 MVP states; end-users see read-only progress + Close Own Request */}
                {canManageAllStatuses ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MVP_STATUS_ORDER.map((statusKey) => {
                      const meta = STATUS_LABELS[statusKey];
                      const isActive =
                        selectedRequest.status === statusKey ||
                        (statusKey === 'closed' && selectedRequest.status === 'resolved');
                      return (
                        <button
                          key={statusKey}
                          type="button"
                          onClick={() => onChangeStatus(selectedRequest.id, statusKey)}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                            isActive
                              ? 'bg-[#355C4A] text-white border-[#355C4A]'
                              : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#54635C] dark:text-[#9BB0A5]">حالة الطلب الحالية:</span>
                      <span
                        className={`px-3 py-1 rounded-lg bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] font-bold ${
                          (STATUS_LABELS[selectedRequest.status] || STATUS_LABELS.new).style
                        }`}
                      >
                        {(STATUS_LABELS[selectedRequest.status] || STATUS_LABELS.new).label}
                      </span>
                      <span className="text-[11px] text-[#7D8C84]">
                        (يُحدّثها فريق الدعم أثناء المتابعة)
                      </span>
                    </div>

                    {!isClosed &&
                      (confirmCloseId === selectedRequest.id ? (
                        <div className="flex items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              onChangeStatus(selectedRequest.id, 'closed');
                              setConfirmCloseId(null);
                            }}
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-[#9B3B48] text-white font-bold"
                          >
                            تأكيد الإغلاق
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCloseId(null)}
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C]"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCloseId(selectedRequest.id)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#9B3B48] text-[11px] font-semibold text-[#54635C] dark:text-[#9BB0A5] hover:text-[#9B3B48] transition-colors"
                        >
                          تم الاكتفاء وإغلاق الطلب
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pl-1">
                <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#7D8C84]">
                    <span className="font-bold text-[#26332D] dark:text-[#E8EDE9]">
                      {selectedRequest.userName}
                    </span>
                    <span className="tabular-nums flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(selectedRequest.createdAt).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                  {selectedRequest.selectedNeeds && selectedRequest.selectedNeeds.length > 0 && (
                    <p className="text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
                      ماذا تحتاج: {selectedRequest.selectedNeeds.join(' · ')}
                    </p>
                  )}
                  <p className="text-sm text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
                    {selectedRequest.message}
                  </p>
                </div>

                {selectedRequest.messages.length === 0 && (
                  <div className="text-center py-8 text-xs text-[#7D8C84]">
                    لا توجد ردود مسجلة بعد. يمكنك إضافة رسالة متابعة أدناه.
                  </div>
                )}

                {selectedRequest.messages.map((m) => {
                  const isSelf = m.senderId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={`p-4 rounded-2xl border space-y-1.5 ${
                        isSelf
                          ? 'bg-[#E7F0EA]/80 dark:bg-[#1E3329] border-[#C5DACD] dark:border-[#2F4E3F] mr-6 sm:mr-10'
                          : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] ml-6 sm:ml-10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#7D8C84]">
                        <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                          {m.senderName} ·{' '}
                          {m.senderRole === 'super_admin' ? 'فريق الإشراف والدعم' : m.senderRole}
                        </span>
                        <span className="tabular-nums">
                          {new Date(m.createdAt).toLocaleTimeString('ar-EG', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
                        {m.message}
                      </p>
                    </div>
                  );
                })}
              </div>

              {isClosed ? (
                <div className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
                  <span>تم إغلاق هذا الطلب. يمكنك إرسال طلب جديد متى احتجت لذلك.</span>
                  <button
                    type="button"
                    onClick={onOpenNewModal}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#355C4A] text-white font-bold"
                  >
                    فتح طلب دعم جديد
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] flex gap-2 mt-4"
                >
                  <input
                    type="text"
                    placeholder="اكتب رسالة متابعة أو دعم..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
                  />
                  <button
                    type="submit"
                    disabled={!replyMessage.trim()}
                    className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>إرسال</span>
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#7D8C84] text-sm gap-2">
              <CheckCircle2 className="w-6 h-6 text-[#355C4A]" />
              <span>اختر طلباً من القائمة لعرض التفاصيل</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
