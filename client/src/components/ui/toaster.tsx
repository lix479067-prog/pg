import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import pandaIcon from "@/assets/panda-toast-icon.webp"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, countdown, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="flex items-start gap-3 relative">
              <img 
                src={pandaIcon} 
                alt="Toast icon" 
                className="w-12 h-12 object-contain flex-shrink-0"
              />
              <div className="grid gap-1 flex-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
              {/* 倒计时显示 */}
              {countdown !== undefined && countdown > 0 && (
                <div className="absolute top-1 right-8 text-amber-400 font-bold text-lg animate-pulse">
                  {countdown}
                </div>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
