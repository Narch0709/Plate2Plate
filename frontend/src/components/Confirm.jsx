import Modal from "./Modal";

export default function Confirm({title, description, close, accept}) {
  return <Modal title={title} close={close}>
    <div className="confirm">
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="tools justify-end">
        <button autoFocus className="secondary" onClick={close}>Go back</button>
        <button className="action-btn destructive" onClick={()=>{close();accept();}}>Confirm</button>
      </div>
    </div>
  </Modal>;
}
