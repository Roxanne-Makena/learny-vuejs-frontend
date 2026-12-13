var app = new Vue ({
    el: '#app',
    data: {
        sitename: "Learny.",
        serverURL: "https://learny-expressjs-backend1.onrender.com",
        courses: [],
        cart:[],
        showCourses: true,
        customerDetails: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            postcode: '',
            country: '',
            paymentMethod: "Bank/Credit Card",
        },
        countries: [
            'United Kingdom',
            'United Arab Emirates',
            'Kenya',
            'United States',
            'Pakistan',
            'Australia',
            'India',
            'Nigeria',
            'South Africa'
        ],
        displayedCourses: [],
        sortAttribute: "rating",
        sortDirection: "descending",   
        searchValue: '',
        orders: [],
    },

    created() {
        this.fetchCourses();

    },


    methods: {
        fetchCourses() {
            console.log("Fetching courses from server to display...");
            var vueApp = this;
            
            fetch(vueApp.serverURL + "/lessons").then(
                function handleGetLessons(response) {
                    response.json().then(
                        function handleLessonsData(lessons) {
                            vueApp.courses = lessons;
                            vueApp.displayedCourses = lessons.slice(0);
                            vueApp.sortCourses(vueApp.sortAttribute, vueApp.sortDirection);
                            console.log(lessons);
                        });
                }
            )
        },

        fetchOrderOnCheckout () {
            console.log("Saving new order to orders collection in db...");
            var vueApp = this;
            var newOrder = {
                customerName: vueApp.customerDetails.firstName + " " + vueApp.customerDetails.lastName,
                email: vueApp.customerDetails.email,
                phone: vueApp.customerDetails.phone,
                customerAddress: vueApp.customerDetails.address + ", " + vueApp.customerDetails.postcode + ", " + vueApp.customerDetails.country,
                paymentMethod: vueApp.customerDetails.paymentMethod,
                totalSpacesBooked: vueApp.cartItemCount,
                orderTotal: vueApp.cartTotal,
                orderDate: new Date().toISOString(),
                lessons: vueApp.cart.map(function (cartItem) {
                    return {
                        lessonID: cartItem._id,
                        title: cartItem.title,
                        quantity: cartItem.quantity,
                        total: cartItem.total
                    };
                })
            };

            fetch(vueApp.serverURL + "/collection/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newOrder)
            }).then(
                function handlePostOrder(response) {
                    response.json().then(
                        function handleOrderSaved(savedOrder) {
                            alert("Checkout complete!");
                            vueApp.cart = [];
                            vueApp.showCourses = true;
                            console.log(savedOrder);
                        });
                }
            );
        },


        showCartPage() {
            this.showCourses = this.showCourses ? false : true;
            // this.showCourses = false;
        },

        showCoursePage () {
            this.showCourses = true;
        },

        canAddToCart(course) {
            return course.spacesAvailable > 0;
        },

        isCourseInCart(course) {
            return this.cart.find(function(item) {
                    return item.id === course.id;
                });
        },

        addToCart(course) {
            if (this.canAddToCart(course)) {
                
                let courseInCart = this.isCourseInCart(course);

                if (courseInCart) {
                    courseInCart.quantity++;
                    courseInCart.total = courseInCart.price * courseInCart.quantity;
                } else {
                    this.cart.push({
                        id: course.id,
                        image: course.image,
                        title: course.title,
                        description: course.description,
                        location: course.location,
                        price: course.price,
                        spacesAvailable: course.spacesAvailable,
                        rating: course.rating,
                        quantity: 1,
                        total: course.price
                    });
                }
                course.spacesAvailable--;
            }
            // console.log(this.cart);
            console.log(JSON.stringify(this.cart, null, 2));
        },

        isValidPhone () {
            const phoneOrder = /^[0-9]+$/;
            const phoneLength = this.customerDetails.phone.length >= 10;
            return phoneOrder.test(this.customerDetails.phone) && phoneLength;
        },

        isValidFirstName() {
            const nameOrder = /^[A-Za-z-']+$/;
            return nameOrder.test(this.customerDetails.firstName);
        },

        isValidLastName() {
            const nameOrder = /^[A-Za-z-']+$/;
            return nameOrder.test(this.customerDetails.lastName);
        },

        isValidName() {
            return this.isValidFirstName() && this.isValidLastName();
        },

        sortCourses(attr, dir) {
            this.sortAttribute = attr;
            this.sortDirection = dir;

            let coursesArray = this.courses.slice(0);

            function compare (a,b) {
                let valueA;
                let valueB;

                switch(attr) {
                    case "title":
                        valueA = a.title;
                        valueB = b.title;
                        break;
                    
                    case "location":
                        valueA = a.location;
                        valueB = b.location;
                        break;

                    case "price":
                        valueA = a.price;
                        valueB = b.price;
                        break;

                    case "spacesAvailable":
                        valueA = a.spacesAvailable;
                        valueB = b.spacesAvailable;
                        break;
                    
                    case "rating":
                        valueA = a.rating;
                        valueB = b.rating;
                        break;
                }

                if (valueA > valueB) {
                    return dir === "ascending" ? 1 : -1;
                }

                if (valueA < valueB) {
                    return dir === "ascending" ? -1 : 1;
                }
                return 0;
            }
            this.displayedCourses = coursesArray.sort(compare);
        },

        resetSort() {
            this.displayedCourses = this.courses.slice(0);
            this.sortAttribute = "rating";
            this.sortDirection = "descending";
        },

        removeFromCart(course) {
            let courseInCart = this.isCourseInCart(course);

            if (courseInCart) {
                let courseInMainList = this.courses.find(
                    function(subj) {
                        return subj.title === courseInCart.title;
                });
                courseInMainList.spacesAvailable++; 
                
                courseInCart.quantity--;
                courseInCart.total= courseInCart.price * courseInCart.quantity;

                if(courseInCart.quantity === 0) {
                    let cartIndex = this.cart.indexOf(courseInCart);
                    this.cart.splice(cartIndex, 1);  
                }
            }
            
            console.log(JSON.stringify(this.cart, null, 2));
        },

        searchFor(value) {
            let searchValue = value.toLowerCase().trim();

            this.displayedCourses = this.courses.filter(course => {
                return course.title.toLowerCase().includes(searchValue) ||
                    course.location.toLowerCase().includes(searchValue);
            });
        },
    },

    computed: {
        cartItemCount() {
            const initialValue = 0;

            return this.cart.reduce(function(itemCount, course){
                return itemCount + course.quantity;
            }, initialValue);
        },

        cartTotal() {
            const initialTotal = 0;

            return this.cart.reduce(function(sumTotal, course){
                return sumTotal + course.total;
            }, initialTotal);
        },

        checkoutEnabled() {
            return this.isValidName() && this.isValidPhone();
        },
    }
});