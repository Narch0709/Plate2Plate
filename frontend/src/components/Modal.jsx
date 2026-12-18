import { useEffect, useRef } from "react";

export default function Modal({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-label={title} onCancel={close}
    className="m-auto bg-transparent max-h-[90dvh] max-w-[94vw] backdrop:bg-black/55">{children}</dialog>;
}
