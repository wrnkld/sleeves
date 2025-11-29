import { useParams } from "react-router-dom";

const Album = () => {
  const { id } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Album Detail</h1>
      <p>Album ID: {id}</p>
    </div>
  );
};

export default Album;
