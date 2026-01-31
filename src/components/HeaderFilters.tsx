import { useLocation, useNavigate } from "react-router-dom";
import { PillTabsList, PillTabsTrigger } from "@/components/ui/pill-tabs";

const HeaderFilters = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const getActiveTab = () => {
    if (location.pathname === "/feed") {
      const tab = new URLSearchParams(location.search).get("tab");
      return tab === "featured" ? "featured" : "feed";
    }
    return "feed";
  };

  const handleTabChange = (value: string) => {
    if (value === "feed") {
      navigate("/feed");
    } else {
      navigate(`/feed?tab=${value}`);
    }
  };

  const activeTab = getActiveTab();

  return (
    <PillTabsList>
      <PillTabsTrigger 
        value="feed" 
        isActive={activeTab === "feed"}
        onClick={() => handleTabChange("feed")}
      >
        Feed
      </PillTabsTrigger>
      <PillTabsTrigger 
        value="featured"
        isActive={activeTab === "featured"}
        onClick={() => handleTabChange("featured")}
      >
        Featured
      </PillTabsTrigger>
    </PillTabsList>
  );
};

export default HeaderFilters;
