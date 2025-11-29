import { useParams } from "react-router-dom";

const List = () => {
  const { id } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">List Detail</h1>
      <p>List ID: {id}</p>
    </div>
  );
};

export default List;
