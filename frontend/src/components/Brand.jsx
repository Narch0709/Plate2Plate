export default function Brand({className = ""}) {
  return <span className={"brandmark " + className}>
    <img src="/favicon.svg" alt="" width="37" height="37"/>
    <span>Plate<span className="text-accent">2</span>Plate</span>
  </span>;
}
