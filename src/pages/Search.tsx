import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Search = () => {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Search</h1>
      
      <Input
        type="text"
        placeholder="Search..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="mb-4"
      />

      <Tabs defaultValue="albums">
        <TabsList>
          <TabsTrigger value="albums">Albums</TabsTrigger>
          <TabsTrigger value="artists">Artists</TabsTrigger>
        </TabsList>
        <TabsContent value="albums">
          <p>Album results placeholder</p>
        </TabsContent>
        <TabsContent value="artists">
          <p>Artist results placeholder</p>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;
