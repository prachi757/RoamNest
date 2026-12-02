const Listing=require("../models/listing");
const axios=require("axios");

module.exports.index=async (req,res,next)=>{
  let filter = {}; 
  if(req.query.category){
    filter.category = req.query.category;
  }
  if(req.query.country){
    filter.country = {
      $regex: req.query.country,
      $options: "i"
  }
};

  const allListings = await Listing.find(filter);
  res.render("listings/index.ejs",{allListings,selectedCategory:req.query.category});
}



module.exports.renderNewForm=(req,res)=>{
    res.render("listings/new.ejs");
}

module.exports.showListing=async(req,res,next)=>{
    let {id}=req.params;
    const listing=await Listing.findById(id).populate({path:"reviews",populate:{path:"author"}}).populate("owner");
    if(!listing){
        req.flash("error","Listing you requested for does not exist!")
        return res.redirect("/listings");
    }
    console.log(listing);
    res.render("listings/show.ejs",{listing});
}

module.exports.createListing = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new Error("Please upload a listing image");
    }

    const url = req.file.path;
    const filename = req.file.filename;
    const location = req.body.listing.location;

    // Photon API - OpenStreetMap data
    const geoResponse = await axios.get(
      "https://photon.komoot.io/api/",
      {
        params: {
          q: location,
          limit: 1
        },
        timeout: 15000
      }
    );

    const features = geoResponse.data.features;

    if (!features || features.length === 0) {
      req.flash("error", "Location not found");
      return res.redirect("/listings/new");
    }

    // Photon coordinates: [longitude, latitude]
    const coordinates = features[0].geometry.coordinates;

    const newListing = new Listing(req.body.listing);

    newListing.owner = req.user._id;
    newListing.image = { url, filename };

    newListing.geometry = {
      type: "Point",
      coordinates: coordinates
    };

    await newListing.save();

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");

  } catch (err) {
    console.error("CREATE LISTING ERROR:", err);
    next(err);
  }
};


module.exports.renderEditForm=async(req,res,next)=>{
  const categories = ["Trending","Iconic Cities","Rooms","Mountains","Castles","Amazing Pools","Camping","Farms","Arctic","Boats","Domes"];
        let {id}=req.params;
        const listing=await Listing.findById(id);
        if(!listing){
            req.flash("error","Listing you requested for does not exist!");
            return res.redirect("/listings");
        }

        let originalImageUrl=listing.image.url;
        originalImageUrl=originalImageUrl.replace("/upload","/upload/w_250");
        res.render("listings/edit.ejs",{listing,originalImageUrl,categories});
}

module.exports.updateListing=async(req,res,next)=>{
    let {id}=req.params;
    let listing=await Listing.findByIdAndUpdate(id,{...req.body.listing});
    if(typeof req.file !== "undefined"){
        let url=req.file.path;
        let filename=req.file.filename;
        listing.image={url,filename};
        await listing.save();    
    }
    req.flash("success","Listing Updated!")
    res.redirect(`/listings/${id}`);

}

module.exports.destroyListing=async(req,res,next)=>{
    let {id}=req.params;
    let deletedListing=await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success","Listing Deleted!")
    res.redirect("/listings");
}