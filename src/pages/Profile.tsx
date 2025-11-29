import { useParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Profile = () => {
  const { username } = useParams();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Profile: {username}</h1>

      <Tabs defaultValue="favorites">
        <TabsList>
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="current">Current</TabsTrigger>
          <TabsTrigger value="lists">Lists</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>
        <TabsContent value="favorites">
          <p>Favorites placeholder</p>
        </TabsContent>
        <TabsContent value="current">
          <p>Current placeholder</p>
        </TabsContent>
        <TabsContent value="lists">
          <p>Lists placeholder</p>
        </TabsContent>
        <TabsContent value="reviews">
          <p>Reviews placeholder</p>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
