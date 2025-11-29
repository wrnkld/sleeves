import { useParams } from "react-router-dom";

const Artist = () => {
  const { id } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Artist Detail</h1>
      <p>Artist ID: {id}</p>
    </div>
  );
};

export default Artist;
